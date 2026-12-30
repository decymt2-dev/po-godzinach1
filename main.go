package main

import (
	"bytes"
	"crypto/rand"
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io/fs"
	"math"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"runtime"
	"sort"
	"strings"
	"sync"
	"time"
	"unicode"
)

//go:embed www
var files embed.FS

type Input struct {
	Rim, Drop                   int
	Wing                        bool
	Paint                       string
	Night, Rain                 bool
	Model                       int
	Token, Name, K, Action, Map string
	Yaw                         float64
}
type Player struct {
	ID, Car, HP, Hits       int
	Name, Anim              string
	X, Z, A, T, Score, Down float64
	ready                   bool
	last                    time.Time
	k                       string
	cool                    float64
	Next, Laps              int
	Lap, Best, Previous     float64
	lapStart                time.Time
}
type Car struct {
	Wet                    bool
	Fuel                   float64
	Rim, Drop              int
	Wing                   bool
	Paint                  string
	ID, Model              int
	Lights, Hazard         bool
	owner                  int
	X, Z, A, Vx, Vz, Steer float64
	Driver                 int
	Drift                  bool
	handTime               float64
	Spin, Slip             float64
	Y, Vy, Pitch           float64
	Air, Brake             bool
	ramp                   int
}

var lock sync.Mutex
var seq int

func key() string               { b := make([]byte, 12); rand.Read(b); return hex.EncodeToString(b) }
func capv(x, m float64) float64 { return math.Min(m, math.Max(-m, x)) }
func (m *Room) leave(p *Player) {
	cars := m.cars
	if p.Car >= 0 {
		c := &cars[p.Car]
		c.Driver = 0
		p.X = m.boundX(c.X - 1.6*math.Cos(c.A))
		p.Z = m.boundZ(c.Z - 1.6*math.Sin(c.A))
		p.Car = -1
		p.ready = false
		p.Lap = 0
		p.Next = 0
		p.lapStart = time.Time{}
	}
}
func (m *Room) action(p *Player, s string) {
	cars, players := m.cars, m.players
	if p.Down > 0 {
		return
	}
	if p.Car >= 0 && (s == "l" || s == "v") {
		c := &cars[p.Car]
		if s == "l" {
			c.Lights = !c.Lights
		} else {
			c.Hazard = !c.Hazard
		}
		return
	}
	if s == "e" {
		if p.Car >= 0 {
			c := cars[p.Car]
			if !c.Air && math.Hypot(c.Vx, c.Vz) < 1.5 {
				m.leave(p)
			}
			return
		}
		best := 3.7
		for i, c := range cars {
			if d := math.Hypot(c.X-p.X, c.Z-p.Z); c.Driver == 0 && d < best {
				p.Car = i
				best = d
			}
		}
		if p.Car >= 0 {
			cars[p.Car].Driver = p.ID
		}
		return
	}
	if p.cool > 0 || p.Car >= 0 {
		return
	}
	if s == "f" {
		p.Anim = s
		p.T = 1.6
		p.cool = .4
		return
	}
	if s != "j" && s != "k" {
		return
	}
	p.Anim = s
	p.T = .35
	p.cool = .46
	damage := 20
	if s == "k" {
		p.T = .5
		p.cool = .72
		damage = 34
	}
	for _, q := range players {
		if q != p && q.Car < 0 && q.Down <= 0 && math.Hypot(q.X-p.X, q.Z-p.Z) < 2.1 {
			p.A = math.Atan2(q.X-p.X, p.Z-q.Z)
			q.HP -= damage
			q.X = m.boundX(q.X + .55*math.Sin(p.A))
			q.Z = m.boundZ(q.Z - .55*math.Cos(p.A))
			if q.HP <= 0 {
				q.Down = 3
				q.HP = 0
				p.Hits++
			}
			break
		}
	}
}
func (m *Room) spawn(p *Player, model int) {
	if model < 0 || model > 8 {
		model = 0
	}
	best := -1.
	if m.track.ID == "marki" {
		// Angle bays towards the central aisle. Keep the driver's door accessible.
		a := 57. * math.Pi / 180
		sn, cs := math.Sincos(a)
		var cx, cz float64
		for _, u := range []float64{6, 10, 14, 18, 2, -2, -6, -10, -14, -18} {
			x, z := 9-cs*u-sn*7, 11+sn*u-cs*7
			gap := 1000.
			for _, c := range m.cars {
				gap = math.Min(gap, math.Hypot(c.X-x, c.Z-z))
			}
			if gap > best {
				cx, cz, best = x, z, gap
			}
			if gap >= 3.9 {
				break
			}
		}
		p.X, p.Z = cx, cz+3
		m.cars = append(m.cars, Car{Fuel: 100, ID: p.ID, owner: p.ID, Model: model, X: cx, Z: cz, A: a})
		return
	}
	for _, z := range []float64{22, 29} {
		for _, x := range []float64{0, -4, 4, -8, 8} {
			gap := 1000.
			for _, c := range m.cars {
				gap = math.Min(gap, math.Hypot(c.X-x, c.Z-z))
			}
			if gap > best {
				best = gap
				p.X = x
				p.Z = z + 3
			}
			if gap >= 3.9 {
				break
			}
		}
		if best >= 3.9 {
			break
		}
	}
	m.cars = append(m.cars, Car{Fuel: 100, ID: p.ID, owner: p.ID, Model: model, X: p.X, Z: p.Z - 3, Lights: m.track.ID == "dusk"})
}

// Keep any borrowed vehicle in play if its original owner disconnects.
func (m *Room) depart(p *Player) {
	m.leave(p)
	for i, c := range m.cars {
		if c.owner != p.ID {
			continue
		}
		if c.Driver != 0 {
			for j, b := range m.cars {
				if b.Driver == 0 {
					m.cars[i].owner = b.owner
					i = j
					break
				}
			}
		}
		m.cars = append(m.cars[:i], m.cars[i+1:]...)
		for _, q := range m.players {
			if q.Car > i {
				q.Car--
			}
		}
		return
	}
}

var simulationMS = time.Now().UnixMilli()

func tick() {
	lock.Lock()
	defer lock.Unlock()
	simulationMS = time.Now().UnixMilli()
	for id, m := range rooms {
		m.step()
		if len(m.players) == 0 {
			delete(rooms, id)
		}
	}
}
func (m *Room) step() {
	cars, players := m.cars, m.players
	const dt = 1. / 60
	for id, p := range players {
		if time.Since(p.last) > 8*time.Second {
			m.depart(p)
			cars = m.cars
			delete(players, id)
			continue
		}
		if time.Since(p.last) > 350*time.Millisecond {
			p.k = ""
		}
		p.cool -= dt
		p.T -= dt
		if p.T <= 0 {
			p.Anim = ""
		}
		if p.Down > 0 {
			p.Down -= dt
			if p.Down <= 0 {
				p.HP = 100
				p.X = 0
				p.Z = 29
			}
			continue
		}
		if p.Car >= 0 {
			continue
		}
		dx, dz := axis(p.k, "d", "a"), axis(p.k, "s", "w")
		if dx != 0 || dz != 0 {
			a := p.A
			v := .08
			if strings.Contains(p.k, "r") {
				v = .13
			}
			l := math.Hypot(dx, dz)
			p.X = m.boundX(p.X + v*(dx*math.Cos(a)-dz*math.Sin(a))/l)
			p.Z = m.boundZ(p.Z + v*(dx*math.Sin(a)+dz*math.Cos(a))/l)
		}
		for _, c := range cars {
			sn, cs := math.Sincos(c.A)
			x, z := p.X-c.X, p.Z-c.Z
			u, v := x*cs+z*sn, z*cs-x*sn
			if math.Abs(u) < 1.18 && math.Abs(v) < 2.55 {
				if 1.18-math.Abs(u) < 2.55-math.Abs(v) {
					u = math.Copysign(1.18, u)
				} else {
					v = math.Copysign(2.55, v)
				}
				p.X = c.X + u*cs - v*sn
				p.Z = c.Z + u*sn + v*cs
			}
		}
		collide(&p.X, &p.Z, .34, m.track.Items, nil, nil)
		if m.track.ID == "marki" {
			cityHit(&p.X, &p.Z, .34, nil, nil)
		}
	}
	for i := range cars {
		c := &cars[i]
		var driver *Player
		k := ""
		for _, p := range players {
			if p.ID == c.Driver {
				driver = p
				k = p.k
			}
		}
		oldX, oldZ := c.X, c.Z
		c.Brake = strings.ContainsAny(k, "hb") || strings.Contains(k, "s") && c.Vx*math.Sin(c.A)-c.Vz*math.Cos(c.A) > 0
		if !c.Air {
			sn, cs := math.Sincos(c.A)
			v := c.Vx*sn - c.Vz*cs
			hand := strings.Contains(k, "h")
			// The handbrake releases rear grip progressively. Countersteer brings the rear in.
			speed := math.Hypot(c.Vx, c.Vz)
			rear := 0.
			if hand {
				rear = capv(speed/8, 1)
			}
			rate := 4.
			if hand {
				rate = 15
			}
			c.Slip += (rear - c.Slip) * dt * rate
			c.Steer += (axis(k, "d", "a") - c.Steer) * .145
			lateral := c.Vx*cs + c.Vz*sn
			balance := capv(lateral/math.Max(speed, 1), 1)
			target := c.Steer * (1.55 + 1.22*c.Slip) * capv(v/6, 1)
			if math.Abs(balance) > .69 && balance*target < 0 {
				target *= math.Max(.12, 1-(math.Abs(balance)-.69)*4)
			}
			c.Spin += (target - c.Spin) * dt * (10 - 4*c.Slip)
			c.A += c.Spin * dt
			grip := 7.4 - 6.65*c.Slip
			if c.Wet {
				grip *= .72
			}
			sn, cs = math.Sincos(c.A)
			v = c.Vx*sn - c.Vz*cs
			side := c.Vx*cs + c.Vz*sn
			acc := axis(k, "w", "s")
			power := [...]float64{11, 10, 10.5, 12, 11.6, 10.9, 10.8, 10.7, 10.3}[c.Model]
			if m.track.ID == "marki" && c.Fuel <= 0 {
				power = 3
			}
			if acc*v < 0 {
				power = 20
			}
			v += dt * (power*acc - .26*v)
			if strings.Contains(k, "b") {
				v = math.Copysign(math.Max(0, math.Abs(v)-26*dt), v)
				side *= .84
			}
			if acc == 0 && math.Abs(v) < .15 {
				v = 0
			}
			if v < -10 {
				v = -10
			}
			if hand {
				c.handTime += dt
			} else {
				c.handTime = 0
			}
			if hand && acc != 0 {
				v *= 1 - .38*dt
			}
			if hand && acc == 0 {
				if math.Abs(c.Steer) > .1 && c.handTime < .42 {
					v *= .992
				} else {
					v *= .946
				}
			}
			if driver == nil {
				v *= .92
			}
			side *= 1 - grip*dt
			c.Drift = c.Y == 0 && driver != nil && math.Abs(side) > 3 && math.Abs(v) > 4
			if c.Drift {
				driver.Score += math.Abs(side) * dt * 10
				if int(driver.Score) > 0 && driver.Name != "" {
					recordDrift(m.track.ID, driver.Name, c.Model, int(driver.Score))
				}
			}
			c.Vx = v*sn + side*cs
			c.Vz = -v*cs + side*sn
		} else {
			c.Drift = false
			c.Spin *= .95
			c.A += c.Spin * dt
		}
		c.X += c.Vx * dt
		c.Z += c.Vz * dt
		for j := 0; j < i; j++ {
			b := &cars[j]
			x, z := c.X-b.X, c.Z-b.Z
			d := math.Hypot(x, z)
			if math.Abs(c.Y-b.Y) < 1.45 && d < 3 && d > 0 {
				f := (3 - d) / d * .5
				c.X += x * f
				c.Z += z * f
				b.X -= x * f
				b.Z -= z * f
				if m.track.ID == "marki" {
					curb(b, b.X+x*f, b.Z+z*f)
				}
			}
		}
		c.vertical(m.track.Items, oldX, oldZ)
		collideHeight(&c.X, &c.Z, 1.18, m.track.Items, &c.Vx, &c.Vz, c.Y)
		if driver != nil {
			m.timeLap(driver, c, oldX, oldZ, time.Now())
		}
		if m.track.ID == "marki" {
			cityHit(&c.X, &c.Z, 1.3, &c.Vx, &c.Vz)
			curb(c, oldX, oldZ)
			roadDrive(c, driver, simulationMS)
			if c.X != m.boundX(c.X) {
				c.X = m.boundX(c.X)
				c.Vx *= -.28
			}
			if c.Z != m.boundZ(c.Z) {
				c.Z = m.boundZ(c.Z)
				c.Vz *= -.28
			}
			continue
		}
		if math.Abs(c.X) > 97.4 {
			c.X = capv(c.X, 97.4)
			c.Vx *= -.36
		}
		if math.Abs(c.Z) > 77.4 {
			c.Z = capv(c.Z, 77.4)
			c.Vz *= -.36
		}
	}
}
func axis(k, a, b string) float64 {
	v := 0.
	if strings.Contains(k, a) {
		v++
	}
	if strings.Contains(k, b) {
		v--
	}
	return v
}
func state(w http.ResponseWriter, r *http.Request) {
	var in Input
	if r.Method != "POST" || r.Header.Get("X-Game") != "1" || json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&in) != nil {
		w.WriteHeader(400)
		return
	}
	lock.Lock()
	defer lock.Unlock()
	if in.Map == "" {
		in.Map = "parking"
	}
	layout, ok := layouts[in.Map]
	if !ok {
		w.WriteHeader(404)
		return
	}
	m := rooms[in.Map]
	if m == nil {
		if len(rooms) >= 64 {
			w.WriteHeader(429)
			return
		}
		m = room(layout)
		rooms[in.Map] = m
	}
	players := m.players
	p := players[in.Token]
	if p == nil {
		if len(players) >= 10 {
			w.WriteHeader(429)
			return
		}
		seq++
		in.Token = key()
		name := []rune(strings.TrimSpace(in.Name))
		if len(name) > 14 {
			name = name[:14]
		}
		p = &Player{ID: seq, Name: string(name), Z: 28, X: float64((seq-1)%3-1) * 4, Car: -1, HP: 100}
		m.spawn(p, in.Model)
		car := &m.cars[len(m.cars)-1]
		if len(in.Paint) == 7 && in.Paint[0] == '#' {
			if _, err := hex.DecodeString(in.Paint[1:]); err == nil {
				car.Paint = in.Paint
			}
		}
		car.Lights = in.Night
		car.Wet = in.Rain
		if in.Rim >= 0 && in.Rim <= 4 {
			car.Rim = in.Rim
		}
		if in.Drop >= 0 && in.Drop <= 6 {
			car.Drop = in.Drop
		}
		car.Wing = in.Wing
		players[in.Token] = p
	}
	p.last = time.Now()
	p.k = in.K
	p.A = math.Mod(in.Yaw, 2*math.Pi)
	m.action(p, in.Action)
	list := []*Player{}
	for _, q := range players {
		list = append(list, q)
	}
	data, _ := json.Marshal([]any{in.Token, p.ID, list, m.cars, simulationMS})
	w.Header().Set("Content-Type", "application/json")
	lock.Unlock()
	w.Write(data)
	lock.Lock()
}
func main() {
	if writeKey != "" {
		fmt.Printf("Drift writer ID %x\n", sha256.Sum256([]byte(writeKey)))
		go flushLoop()
	}
	root, _ := fs.Sub(files, "www")
	path := "/" + key()[:8] + "/"
	port := os.Getenv("PORT")
	internet := port != ""
	if internet {
		path = "/"
	} else {
		port = "8765"
	}
	mux := http.NewServeMux()
	mux.Handle(path, http.StripPrefix(path, http.FileServer(http.FS(root))))
	mux.HandleFunc(path+"state", state)
	mux.HandleFunc(path+"maps", mapsAPI)
	mux.HandleFunc(path+"ranking", rankingAPI)
	go func() {
		for {
			restore()
			if loaded {
				return
			}
			time.Sleep(15 * time.Second)
		}
	}()
	ln, err := net.Listen("tcp4", ":"+port)
	if err != nil {
		fmt.Println(err)
		fmt.Scanln()
		return
	}
	if !internet {
		fmt.Println("PO GODZINACH | LAN     Ctrl+C = koniec gry\nPodaj znajomym adres sieci lokalnej:")
		ips, _ := net.InterfaceAddrs()
		for _, addr := range ips {
			ip, _, _ := net.ParseCIDR(addr.String())
			if ip.To4() != nil && ip.IsPrivate() {
				fmt.Printf("http://%s:8765%s\n", ip, path)
			}
		}
		local := "http://127.0.0.1:8765" + path
		fmt.Println("Ten komputer:", local)
	} else {
		fmt.Println("Parking online", port)
	}
	go func() {
		for range time.NewTicker(time.Second / 60).C {
			tick()
		}
	}()
	if !internet && runtime.GOOS == "windows" {
		local := "http://127.0.0.1:8765" + path
		exec.Command("rundll32", "url.dll,FileProtocolHandler", local).Start()
	}
	server := http.Server{ReadTimeout: 4 * time.Second, WriteTimeout: 4 * time.Second, Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		host, _, _ := net.SplitHostPort(r.RemoteAddr)
		ip := net.ParseIP(host)
		if internet || ip.IsPrivate() || ip.IsLoopback() {
			mux.ServeHTTP(w, r)
		} else {
			w.WriteHeader(403)
		}
	})}
	server.Serve(ln)
}

type Track struct {
	ID    string   `json:"id"`
	Title string   `json:"title"`
	Items [][3]int `json:"items"`
}
type Room struct {
	players map[string]*Player
	cars    []Car
	track   Track
	gates   [][3]int
}

func room(t Track) *Room {
	var gates [][3]int
	for _, b := range t.Items {
		if b[0] == 17 || b[0] == 18 {
			gates = append(gates, b)
			break
		}
	}
	for _, b := range t.Items {
		if b[0] == 19 || b[0] == 20 {
			gates = append(gates, b)
		}
	}
	return &Room{track: t, gates: gates, players: map[string]*Player{}}
}

var layouts = presets()
var rooms = map[string]*Room{}
var order = []string{"marki", "dusk", "parking", "jump", "rings", "dock", "slalom", "eight", "port", "open"}

func presets() map[string]Track {
	out := map[string]Track{"marki": {"marki", "Marki • Ząbki • Zabraniecka", [][3]int{}}}
	for i, name := range []string{"Parking • Klasyk", "Slalom • Sprint", "Ósemka • Drift", "Port • Labirynt", "Pusta płyta", "Lotnisko • Skoki", "Rondo • Czasówka", "Terminal • Kontenery", "Bulwary • Wieczór"} {
		id := []string{"parking", "slalom", "eight", "port", "open", "jump", "rings", "dock", "dusk"}[i]
		t := Track{id, name, [][3]int{}}
		add := func(k, x, z int) { t.Items = append(t.Items, [3]int{k, x, z}) }
		loop := func(cx, cz, r, n, k int) {
			for j := 0; j < n; j++ {
				a := 2 * math.Pi * float64(j) / float64(n)
				add(k, cx+int(math.Round(float64(r)*math.Cos(a))), cz+int(math.Round(float64(r)*math.Sin(a))))
			}
		}
		switch i {
		case 8:
			add(17, 0, 9)
			add(19, 0, -29)
			add(20, 35, -52)
			add(19, 68, -7)
			add(20, 32, 49)
			add(20, -33, 49)
			add(19, -69, 0)
			add(20, -37, -52)
			for _, x := range []int{-43, 43} {
				add(16, x, -20)
				add(16, x, 17)
				loop(x, -20, 17, 12, 0)
				loop(x, 17, 17, 12, 0)
			}
			for x := -84; x <= 84; x += 6 {
				add(1, x, -68)
				add(1, x, 67)
			}
			add(10, 81, -25)
			add(12, -81, 25)
		case 0:
			for _, x := range []int{-21, 0, 21} {
				add(5, x, 0)
				loop(x, 0, 4, 12, 0)
			}
		case 1:
			for j := 0; j < 7; j++ {
				x := j*12 - 36
				for _, z := range []int{-18, 8} {
					shift := j%2*10 - 5
					add(0, x, z+shift-4)
					add(0, x, z+shift+4)
					add(4, x, z+shift)
				}
			}
			for x := -30; x <= 30; x += 5 {
				add(1, x, -5)
			}
		case 2:
			for _, x := range []int{-16, 16} {
				add(5, x, -5)
				loop(x, -5, 6, 14, 3)
				loop(x, -5, 22, 32, 0)
			}
		case 3:
			for j := -3; j <= 3; j++ {
				x := j * 11
				for z := -29; z <= 26; z += 5 {
					if (j%2 == 0 && z < 10) || (j%2 != 0 && z > -15) {
						add(2, x, z)
					}
				}
				add(3, x, -32)
				add(0, x, 14)
			}
		}
		if i >= 5 && i < 8 {
			add(17, 0, 13)
			switch i {
			case 5:
				add(19, 0, -43)
				add(20, 36, -59)
				add(19, 72, -8)
				add(20, 34, 52)
				add(10, 0, -8)
				add(14, 0, -23)
				add(8, 72, 17)
				add(16, 45, 0)
				for _, x := range []int{-70, -40} {
					add(6, x, -4)
					add(12, x, 44)
				}
				for z := -60; z <= 60; z += 8 {
					for _, x := range []int{-10, 10, 62, 82} {
						add(0, x, z)
					}
				}
				for x := -80; x < 90; x += 12 {
					add(4, x, -69)
				}
			case 6:
				add(19, 0, -40)
				add(20, 36, -60)
				add(19, 72, -8)
				add(19, 72, 38)
				add(20, 34, 60)
				for _, x := range []int{-66, -32, 36} {
					for _, z := range []int{-29, 28} {
						add(16, x, z)
					}
				}
				for _, x := range []int{-13, 13, 59, 85} {
					for z := -42; z <= 46; z += 8 {
						if x != 13 || z < 12 {
							add(0, x, z)
						}
					}
				}
				for _, z := range []int{-71, 71} {
					for x := 0; x <= 75; x += 6 {
						add(1, x, z)
					}
				}
			case 7:
				add(19, 0, -52)
				add(20, -42, -58)
				add(19, -77, -12)
				add(19, -77, 33)
				add(20, -36, 58)
				for _, x := range []int{-90, -63, -14, 14, 54, 86} {
					for z := -36; z <= 36; z += 12 {
						add(15, x, z)
					}
				}
				for _, z := range []int{-43, 43} {
					for x := -56; x <= -20; x += 12 {
						add(14, x, z)
					}
				}
				add(12, -77, 5)
				add(6, 0, -17)
				add(16, 34, -8)
				add(16, 71, 29)
				add(10, 70, -20)
			}
		}
		out[id] = t
	}
	return out
}
func valid(t Track) bool {
	if t.Items == nil || len(t.Items) > 160 || len([]rune(strings.TrimSpace(t.Title))) < 2 || len([]rune(t.Title)) > 32 || strings.IndexFunc(t.Title, unicode.IsControl) >= 0 {
		return false
	}
	starts, points := 0, 0
	for _, b := range t.Items {
		if b[0] == 17 || b[0] == 18 {
			starts++
		}
		if b[0] == 19 || b[0] == 20 {
			points++
		}
		if b[0] < 0 || b[0] > 20 || b[1] < -97 || b[1] > 97 || b[2] < -77 || b[2] > 77 || (b[1] > -10 && b[1] < 10 && b[2] >= 18 && b[2] <= 33) {
			return false
		}
	}
	return starts == 0 && points == 0 || starts == 1 && points > 0
}
func collide(x, z *float64, r float64, items [][3]int, vx, vz *float64) {
	collideHeight(x, z, r, items, vx, vz, 0)
}
func collideHeight(x, z *float64, r float64, items [][3]int, vx, vz *float64, height float64) {
	for _, b := range items {
		if b[0] == 16 {
			dx, dz := *x-float64(b[1]), *z-float64(b[2])
			l := math.Hypot(dx, dz)
			if l < 6+r && height < .75 {
				if l == 0 {
					dx = 1
					l = 1
				}
				dx /= l
				dz /= l
				*x = float64(b[1]) + dx*(6+r)
				*z = float64(b[2]) + dz*(6+r)
				if vx != nil {
					dot := *vx*dx + *vz*dz
					if dot < 0 {
						*vx -= 1.3 * dot * dx
						*vz -= 1.3 * dot * dz
					}
				}
			}
			continue
		}
		if (b[0] < 1 || b[0] > 3) && b[0] != 14 && b[0] != 15 || height > 1.1 && b[0] < 4 || height >= 2.8 {
			continue
		}
		w, d := 2.5, .4
		if b[0] == 14 || b[0] == 15 {
			w, d = 6, 1.3
			if b[0] == 15 {
				w, d = d, w
			}
		}
		if b[0] == 2 {
			w, d = d, w
		}
		if b[0] == 3 {
			w, d = .62, .62
		}
		u, v := *x-float64(b[1]), *z-float64(b[2])
		a, c := w+r-math.Abs(u), d+r-math.Abs(v)
		if a <= 0 || c <= 0 {
			continue
		}
		if a < c {
			*x += math.Copysign(a, u)
			if vx != nil && *vx*u < 0 {
				*vx *= -.24
			}
		} else {
			*z += math.Copysign(c, v)
			if vz != nil && *vz*v < 0 {
				*vz *= -.24
			}
		}
	}
}

const publicKey = "sb_publishable_z_0ytw4i0sQNzEp9HbRRHw_7HVOKdr8"

var endpoint = "https://qlddcsszegldysdzfxbl.supabase.co/rest/v1/tracks"
var client = &http.Client{Timeout: 6 * time.Second}
var writes sync.Mutex
var loaded bool
var nextSave time.Time

func store(method, query string, body []byte) (*http.Response, error) {
	req, err := http.NewRequest(method, endpoint+query, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("apikey", publicKey)
	req.Header.Set("Content-Type", "application/json")
	res, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	if res.StatusCode >= 300 {
		res.Body.Close()
		return nil, fmt.Errorf("database status %d", res.StatusCode)
	}
	return res, nil
}
func restore() {
	writes.Lock()
	defer writes.Unlock()
	if loaded {
		return
	}
	for page := 0; page < 10; page++ {
		res, err := store("GET", fmt.Sprintf("?select=id,title,items&order=created_at.asc&limit=500&offset=%d", page*500), nil)
		if err != nil {
			fmt.Println("maps:", err)
			return
		}
		var list []Track
		err = json.NewDecoder(res.Body).Decode(&list)
		res.Body.Close()
		if err != nil {
			return
		}
		lock.Lock()
		for _, t := range list {
			if _, ok := layouts[t.ID]; !ok && len(t.ID) == 24 && valid(t) {
				layouts[t.ID] = t
				order = append(order, t.ID)
			}
		}
		lock.Unlock()
		if len(list) < 500 {
			break
		}
	}
	loaded = true
}
func mapsAPI(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	if r.Method == "GET" {
		lock.Lock()
		if id := r.URL.Query().Get("id"); id != "" {
			t, ok := layouts[id]
			lock.Unlock()
			if !ok {
				w.WriteHeader(404)
				return
			}
			json.NewEncoder(w).Encode(t)
			return
		}
		type summary struct {
			ID, Title string
			Online    int
		}
		out := []summary{}
		for _, k := range order {
			n := 0
			if m := rooms[k]; m != nil {
				n = len(m.players)
			}
			out = append(out, summary{k, layouts[k].Title, n})
		}
		lock.Unlock()
		if len(out) > 10 {
			sort.SliceStable(out[10:], func(i, j int) bool { return out[i+10].Online > out[j+10].Online })
		}
		json.NewEncoder(w).Encode(out)
		return
	}
	var t Track
	if r.Method != "POST" || r.Header.Get("X-Game") != "1" || json.NewDecoder(http.MaxBytesReader(w, r.Body, 8192)).Decode(&t) != nil || !valid(t) {
		w.WriteHeader(400)
		return
	}
	if !writes.TryLock() {
		w.WriteHeader(429)
		return
	}
	defer writes.Unlock()
	if time.Now().Before(nextSave) {
		w.WriteHeader(429)
		return
	}
	nextSave = time.Now().Add(2 * time.Second)
	t.ID = key()
	t.Title = strings.TrimSpace(t.Title)
	data, _ := json.Marshal(t)
	res, err := store("POST", "", data)
	if err != nil {
		fmt.Println("save:", err)
		w.WriteHeader(503)
		return
	}
	res.Body.Close()
	lock.Lock()
	layouts[t.ID] = t
	order = append(order, t.ID)
	lock.Unlock()
	w.Write(data)
}

// A ramp rises along its arrow. Moving off the lip converts forward speed to lift.
func (c *Car) vertical(items [][3]int, ox, oz float64) {
	const dt = 1. / 60
	floor := 0.
	if c.Y >= 2.8 {
		for _, b := range items {
			if b[0] != 14 && b[0] != 15 {
				continue
			}
			dx, dz := math.Abs(c.X-float64(b[1])), math.Abs(c.Z-float64(b[2]))
			if b[0] == 15 {
				dx, dz = dz, dx
			}
			if dx < 7.18 && dz < 2.48 {
				floor = 2.8
				break
			}
		}
	}
	if c.Air {
		c.Vy -= 15 * dt
		c.Y += c.Vy * dt
		c.Pitch += .08 * (capv(math.Atan2(c.Vy, math.Hypot(c.Vx, c.Vz)), .36) - c.Pitch)
		if c.Y <= floor {
			c.Y = floor
			c.Vy = 0
			c.Air = false
			c.Pitch = 0
		}
		return
	}
	c.Pitch = 0
	if floor > 0 && c.ramp == 0 {
		return
	}
	for index, b := range items {
		k := b[0]
		if k < 6 || k > 13 {
			continue
		}
		dx, dz := []float64{0, 1, 0, -1}[(k-6)%4], []float64{-1, 0, 1, 0}[(k-6)%4]
		u, w := c.X-float64(b[1]), c.Z-float64(b[2])
		along := u*dx + w*dz
		if math.Abs(u*dz-w*dx) > 5.5 || along < -6 {
			continue
		}
		old := (ox-float64(b[1]))*dx + (oz-float64(b[2]))*dz
		if c.ramp != index+1 && !(old <= -5.8 && along > old) {
			continue
		}
		slope := .14
		if k >= 10 {
			slope = .30
		}
		if along < 6 {
			c.ramp = index + 1
			c.Y = (along + 6) * slope
			c.Pitch = math.Atan(slope) * (dx*math.Sin(c.A) - dz*math.Cos(c.A))
			return
		}
		if old < 6 {
			c.Vy = math.Max(0, (c.Vx*dx+c.Vz*dz)*slope)
			break
		}
	}
	c.ramp = 0
	if c.Y > .01 {
		c.Air = true
	} else {
		c.Y = 0
		c.Vy = 0
	}
}

func (m *Room) timeLap(p *Player, c *Car, x, z float64, now time.Time) {
	if len(m.gates) < 2 {
		return
	}
	if !p.lapStart.IsZero() {
		p.Lap = now.Sub(p.lapStart).Seconds()
	}
	b := m.gates[p.Next]
	a, d, side := z-float64(b[2]), c.Z-float64(b[2]), c.X-float64(b[1])
	if b[0]%2 == 0 {
		a, d, side = x-float64(b[1]), c.X-float64(b[1]), c.Z-float64(b[2])
	}
	if math.Abs(side) > 8 || !((a > 0 && d <= 0) || (a < 0 && d >= 0)) {
		return
	}
	if p.Next == 0 {
		if !p.lapStart.IsZero() {
			if p.Lap < 2 {
				return
			}
			p.Previous = p.Lap
			p.Laps++
			if p.Best == 0 || p.Lap < p.Best {
				p.Best = p.Lap
			}
		}
		p.lapStart = now
		p.Lap = 0
	}
	p.Next = (p.Next + 1) % len(m.gates)
}

// Marki uses a metre grid, with the origin beside the supermarket.
func (m *Room) boundX(x float64) float64 {
	if m.track.ID == "marki" {
		return math.Max(-2870, math.Min(1870, x))
	}
	return capv(x, 98)
}
func (m *Room) boundZ(z float64) float64 {
	if m.track.ID == "marki" {
		return math.Max(-2610, math.Min(6030, z))
	}
	return capv(z, 78)
}

// The same centre lines and oriented parking rectangles drive canvas and physics.
// Cache only nearby surfaces per 64 m cell. Closest projection keeps tangential speed.
type surface struct {
	x, z, cos, sin, half, width float64
	lot                         bool
}

func (s surface) local(x, z float64) (float64, float64) {
	x -= s.x
	z -= s.z
	return x*s.cos + z*s.sin, z*s.cos - x*s.sin
}

var lanes = map[[2]int][]surface{}
var stores []surface

func indexLane(s surface) {
	r := s.half + s.width + 5
	for i := int(s.x-r) >> 6; i <= int(s.x+r)>>6; i++ {
		for j := int(s.z-r) >> 6; j <= int(s.z+r)>>6; j++ {
			k := [2]int{i, j}
			lanes[k] = append(lanes[k], s)
		}
	}
}
func curb(c *Car, oldX, oldZ float64) {
	best, dx, dz := math.Inf(1), 0., 0.
	for _, s := range lanes[[2]int{int(c.X) >> 6, int(c.Z) >> 6}] {
		u, v := s.local(c.X, c.Z)
		u -= capv(u, s.half)
		if s.lot {
			v -= capv(v, s.width)
		} else {
			d := math.Hypot(u, v)
			if d <= s.width {
				return
			}
			u *= 1 - s.width/d
			v *= 1 - s.width/d
		}
		dist := u*u + v*v
		if dist < 1e-12 {
			return
		}
		if dist < best {
			best = dist
			dx = u*s.cos - v*s.sin
			dz = u*s.sin + v*s.cos
		}
	}
	if math.IsInf(best, 1) {
		c.X, c.Z, c.Vx, c.Vz = oldX, oldZ, 0, 0
		return
	}
	c.X -= dx
	c.Z -= dz
	if dot := c.Vx*dx + c.Vz*dz; dot > 0 {
		c.Vx -= dot * dx / best
		c.Vz -= dot * dz / best
	}
}

// Server-authoritative sprint. Only a fresh start at ALDI can arm the clock.
const sprintID = "sprint37"
const raceScale = 100000000

type roadPoint struct{ x, z, d float64 }

var route []roadPoint
var checkpoints []roadPoint
var pumps []roadPoint

func roadAt(d float64) (roadPoint, float64, float64) {
	j := sort.Search(len(route), func(i int) bool { return route[i].d >= d })
	j = max(1, min(len(route)-1, j))
	a, b := route[j-1], route[j]
	dx, dz := (b.x-a.x)/(b.d-a.d), (b.z-a.z)/(b.d-a.d)
	return roadPoint{a.x + dx*(d-a.d), a.z + dz*(d-a.d), d}, dx, dz
}
func initRoad(drive []int) {
	for j := 2; j < len(drive); j += 2 {
		p := roadPoint{float64(drive[j]), float64(drive[j+1]), 0}
		if n := len(route); n > 0 {
			a := route[n-1]
			p.d = a.d + math.Hypot(p.x-a.x, p.z-a.z)
			if p.d == a.d {
				continue
			}
		}
		route = append(route, p)
	}
	end := route[len(route)-1]
	for d := 70.; d < end.d-90; d += 180 {
		p, _, _ := roadAt(d)
		checkpoints = append(checkpoints, p)
	}
	checkpoints = append(checkpoints, end)
}
func sprint(p *Player, c *Car, now time.Time) {
	if math.Hypot(c.X-9, c.Z-11) < 23 {
		p.ready = true
		p.Next = 0
		p.Lap = 0
		p.lapStart = time.Time{}
		return
	}
	if !p.ready {
		return
	}
	if p.Next > 0 {
		p.Lap = now.Sub(p.lapStart).Seconds()
	}
	goal := checkpoints[p.Next]
	if math.Hypot(goal.x-c.X, goal.z-c.Z) > 10 {
		return
	}
	if p.Next == 0 {
		p.lapStart = now
	}
	p.Next++
	if p.Next < len(checkpoints) {
		return
	}
	if p.Lap > 160 && p.Lap < 86400 {
		p.Laps++
		p.Previous = p.Lap
		if p.Best == 0 || p.Lap < p.Best {
			p.Best = p.Lap
		}
		if p.Name != "" {
			recordDrift(sprintID, p.Name, c.Model, raceScale-int(math.Round(p.Lap*1000)))
		}
	}
	p.ready = false
	p.Next = 0
	p.Lap = 0
	p.lapStart = time.Time{}
}

// Same timetable on all clients. No independent stream of NPC positions.
func trafficAt(index int, ms int64) (float64, float64) {
	span := route[len(route)-1].d - 240
	d := math.Mod(float64(ms)*.012+float64(index)*span/32, 2*span)
	side := 1.75
	if d > span {
		d = 2*span - d
		side = -side
	}
	p, dx, dz := roadAt(120 + d)
	return p.x - dz*side, p.z + dx*side
}
func roadDrive(c *Car, driver *Player, ms int64) {
	if driver == nil {
		return
	}
	speed := math.Hypot(c.Vx, c.Vz)
	c.Fuel = math.Max(0, c.Fuel-speed/15000)
	for _, p := range pumps {
		if speed < 1.5 && math.Hypot(c.X-p.x, c.Z-p.z) < 10 {
			c.Fuel = math.Min(100, c.Fuel+.45)
		}
	}
	for i := 0; i < 64; i++ {
		x, z := trafficAt(i, ms)
		dx, dz := c.X-x, c.Z-z
		d := dx*dx + dz*dz
		if d > 0 && d < 6.25 {
			if dot := dx*c.Vx + dz*c.Vz; dot < 0 {
				c.Vx -= dot * dx / d
				c.Vz -= dot * dz / d
			}
		}
	}
	sprint(driver, c, time.UnixMilli(ms))
}

var cityBlocks = func() map[[2]int][][4]int {
	var data struct {
		Drive  []int
		Pads   [][5]int
		Houses [][4]int
		Roads  [][]int
		Lots   [][6]int
	}
	raw, err := files.ReadFile("www/marki.json")
	if err != nil {
		panic(err)
	}
	if err = json.Unmarshal(raw, &data); err != nil {
		panic(err)
	}
	extra, err := files.ReadFile("www/streets.json")
	if err != nil {
		panic(err)
	}
	var more [][]int
	if err = json.Unmarshal(extra, &more); err != nil {
		panic(err)
	}
	data.Roads = append(data.Roads, more...)
	initRoad(data.Drive)
	for i, l := range data.Pads {
		a := float64(l[2]) * math.Pi / 180
		indexLane(surface{float64(l[0]), float64(l[1]), math.Cos(a), math.Sin(a), float64(l[3]) - .6, float64(l[4]) - .6, true})
		if i >= 2 {
			pumps = append(pumps, roadPoint{float64(l[0]), float64(l[1]), 0})
		}
	}
	for _, r := range data.Roads {
		for j := 4; j < len(r); j += 2 {
			x, z := float64(r[j-2]), float64(r[j-1])
			dx, dz := float64(r[j])-x, float64(r[j+1])-z
			d := math.Hypot(dx, dz)
			if d > 0 {
				indexLane(surface{x + dx/2, z + dz/2, dx / d, dz / d, d / 2, float64(r[1])/2 - .48, false})
			}
		}
	}
	for _, l := range data.Lots {
		a := float64(l[2]) * math.Pi / 180
		s := surface{float64(l[0]), float64(l[1]), math.Cos(a), math.Sin(a), float64(l[3]) - .65, float64(l[4]) - .65, true}
		indexLane(s)
		d := float64(l[5]) / 2
		s.x += s.sin * (float64(l[4]) + d)
		s.z -= s.cos * (float64(l[4]) + d)
		s.width = d
		s.half = math.Min(32, float64(l[3]))
		if l[0] == -2555 {
			s.half = 54
		}
		stores = append(stores, s)
	}
	grid := map[[2]int][][4]int{}
	for _, b := range data.Houses {
		for x := (b[0] - b[2] - 3) >> 6; x <= (b[0]+b[2]+3)>>6; x++ {
			for z := (b[1] - b[2] - 3) >> 6; z <= (b[1]+b[2]+3)>>6; z++ {
				k := [2]int{x, z}
				grid[k] = append(grid[k], b)
			}
		}
	}
	return grid
}()

func cityHit(x, z *float64, r float64, vx, vz *float64) {
	for _, s := range stores {
		u, v := s.local(*x, *z)
		if math.Abs(u) >= s.half+r || math.Abs(v) >= s.width+r {
			continue
		}
		nx, nz := -s.sin, s.cos
		delta := math.Copysign(s.width+r, v) - v
		if s.half-math.Abs(u) < s.width-math.Abs(v) {
			nx, nz = s.cos, s.sin
			delta = math.Copysign(s.half+r, u) - u
		}
		*x += nx * delta
		*z += nz * delta
		if vx != nil {
			if speed := *vx*nx + *vz*nz; speed*delta < 0 {
				*vx -= 1.24 * speed * nx
				*vz -= 1.24 * speed * nz
			}
		}
	}
	for _, b := range cityBlocks[[2]int{int(*x) >> 6, int(*z) >> 6}] {
		u, v := *x-float64(b[0]), *z-float64(b[1])
		d := float64(b[2]) + r
		if math.Abs(u) >= d || math.Abs(v) >= d {
			continue
		}
		if math.Abs(u) > math.Abs(v) {
			*x = float64(b[0]) + math.Copysign(d, u)
			if vx != nil && *vx*u < 0 {
				*vx *= -.24
			}
		} else {
			*z = float64(b[1]) + math.Copysign(d, v)
			if vz != nil && *vz*v < 0 {
				*vz *= -.24
			}
		}
	}
}

type record struct {
	Track  string `json:"track"`
	Nick   string `json:"nick"`
	Model  int    `json:"model"`
	Points int    `json:"points"`
}

var pending = map[[2]string]record{}
var writeKey = os.Getenv("DRIFT_WRITE_KEY")

func recordDrift(track, nick string, model, points int) {
	k := [2]string{track, strings.ToLower(nick)}
	if points > pending[k].Points && (len(pending) < 4096 || pending[k].Points > 0) {
		pending[k] = record{track, nick, model, points}
	}
}
func pushScores() error {
	lock.Lock()
	data := []record{}
	for _, v := range pending {
		data = append(data, v)
		if len(data) >= 100 {
			break
		}
	}
	lock.Unlock()
	if len(data) == 0 {
		return nil
	}
	body, _ := json.Marshal(map[string]any{"results": data, "credential": writeKey})
	req, _ := http.NewRequest("POST", strings.TrimSuffix(endpoint, "tracks")+"rpc/drift_submit", bytes.NewReader(body))
	req.Header.Set("apikey", publicKey)
	req.Header.Set("Content-Type", "application/json")
	res, err := client.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode >= 300 {
		return fmt.Errorf("drift storage status %d", res.StatusCode)
	}
	lock.Lock()
	defer lock.Unlock()
	for _, v := range data {
		k := [2]string{v.Track, strings.ToLower(v.Nick)}
		if pending[k].Points <= v.Points {
			delete(pending, k)
		}
	}
	return nil
}
func flushLoop() {
	for range time.NewTicker(5 * time.Second).C {
		if err := pushScores(); err != nil {
			fmt.Println(err)
		}
	}
}
func rankingAPI(w http.ResponseWriter, r *http.Request) {
	if r.Method != "GET" {
		w.WriteHeader(405)
		return
	}
	track := r.URL.Query().Get("map")
	lock.Lock()
	_, ok := layouts[track]
	ok = ok || track == sprintID
	lock.Unlock()
	if !ok {
		w.WriteHeader(404)
		return
	}
	path := strings.TrimSuffix(endpoint, "tracks") + "drift_best?select=track,nick,model,points&order=points.desc&limit=20&track=eq." + url.QueryEscape(track)
	req, _ := http.NewRequest("GET", path, nil)
	req.Header.Set("apikey", publicKey)
	res, err := client.Do(req)
	if err != nil {
		w.WriteHeader(503)
		return
	}
	defer res.Body.Close()
	rows := []record{}
	if res.StatusCode != 200 || json.NewDecoder(res.Body).Decode(&rows) != nil {
		w.WriteHeader(503)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(rows)
}
