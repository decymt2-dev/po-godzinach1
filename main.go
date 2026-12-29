package main

import (
	"bytes"
	"crypto/rand"
	"embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io/fs"
	"math"
	"net"
	"net/http"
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
	Token, Name, K, Action, Map string
	Yaw                         float64
}
type Player struct {
	ID, Car, HP, Hits       int
	Name, Anim              string
	X, Z, A, T, Score, Down float64
	last                    time.Time
	k                       string
	cool                    float64
}
type Car struct {
	X, Z, A, Vx, Vz, Steer float64
	Driver                 int
	Drift                  bool
	handTime               float64
}

var lock sync.Mutex
var seq int

func key() string               { b := make([]byte, 12); rand.Read(b); return hex.EncodeToString(b) }
func capv(x, m float64) float64 { return math.Min(m, math.Max(-m, x)) }
func (m *Room) leave(p *Player) {
	cars := &m.cars
	if p.Car >= 0 {
		c := &cars[p.Car]
		c.Driver = 0
		p.X = capv(c.X-1.6*math.Cos(c.A), 48)
		p.Z = capv(c.Z-1.6*math.Sin(c.A), 38)
		p.Car = -1
	}
}
func (m *Room) action(p *Player, s string) {
	cars, players := &m.cars, m.players
	if p.Down > 0 {
		return
	}
	if s == "e" {
		if p.Car >= 0 {
			c := cars[p.Car]
			if math.Hypot(c.Vx, c.Vz) < 1.5 {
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
			q.X = capv(q.X+.55*math.Sin(p.A), 48)
			q.Z = capv(q.Z-.55*math.Cos(p.A), 38)
			if q.HP <= 0 {
				q.Down = 3
				q.HP = 0
				p.Hits++
			}
			break
		}
	}
}
func tick() {
	lock.Lock()
	defer lock.Unlock()
	for id, m := range rooms {
		m.step()
		if len(m.players) == 0 {
			delete(rooms, id)
		}
	}
}
func (m *Room) step() {
	cars, players := &m.cars, m.players
	const dt = 1. / 60
	for id, p := range players {
		if time.Since(p.last) > 8*time.Second {
			m.leave(p)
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
			p.X = capv(p.X+v*(dx*math.Cos(a)-dz*math.Sin(a))/l, 48)
			p.Z = capv(p.Z+v*(dx*math.Sin(a)+dz*math.Cos(a))/l, 38)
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
		sn, cs := math.Sincos(c.A)
		v := c.Vx*sn - c.Vz*cs
		hand := strings.Contains(k, "h")
		grip := 6.
		turn := 1.52
		if hand {
			grip = .72
			turn = 2.28
		}
		c.Steer += (axis(k, "d", "a") - c.Steer) * .13
		c.A += c.Steer * turn * capv(v/6, 1) * dt
		sn, cs = math.Sincos(c.A)
		v = c.Vx*sn - c.Vz*cs
		side := c.Vx*cs + c.Vz*sn
		acc := axis(k, "w", "s")
		power := 11. - float64(i)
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
		c.Drift = driver != nil && math.Abs(side) > 3 && math.Abs(v) > 4
		if c.Drift {
			driver.Score += math.Abs(side) * dt * 10
		}
		c.Vx = v*sn + side*cs
		c.Vz = -v*cs + side*sn
		c.X += c.Vx * dt
		c.Z += c.Vz * dt
		for j := 0; j < i; j++ {
			b := &cars[j]
			x, z := c.X-b.X, c.Z-b.Z
			d := math.Hypot(x, z)
			if d < 3 && d > 0 {
				f := (3 - d) / d * .5
				c.X += x * f
				c.Z += z * f
				b.X -= x * f
				b.Z -= z * f
			}
		}
		collide(&c.X, &c.Z, 1.18, m.track.Items, &c.Vx, &c.Vz)
		if math.Abs(c.X) > 47.4 {
			c.X = capv(c.X, 47.4)
			c.Vx *= -.36
		}
		if math.Abs(c.Z) > 37.4 {
			c.Z = capv(c.Z, 37.4)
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
	players, cars := m.players, &m.cars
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
	data, _ := json.Marshal([]any{in.Token, p.ID, list, cars})
	w.Header().Set("Content-Type", "application/json")
	lock.Unlock()
	w.Write(data)
	lock.Lock()
}
func main() {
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
	cars    [3]Car
	track   Track
}

func room(t Track) *Room {
	return &Room{track: t, players: map[string]*Player{}, cars: [3]Car{{X: -4, Z: 24}, {Z: 24}, {X: 4, Z: 24}}}
}

var layouts = presets()
var rooms = map[string]*Room{}
var order = []string{"parking", "slalom", "eight", "port", "open"}

func presets() map[string]Track {
	out := map[string]Track{}
	for i, name := range []string{"Parking • Klasyk", "Slalom • Sprint", "Ósemka • Drift", "Port • Labirynt", "Pusta płyta"} {
		id := []string{"parking", "slalom", "eight", "port", "open"}[i]
		t := Track{id, name, [][3]int{}}
		add := func(k, x, z int) { t.Items = append(t.Items, [3]int{k, x, z}) }
		loop := func(cx, cz, r, n, k int) {
			for j := 0; j < n; j++ {
				a := 2 * math.Pi * float64(j) / float64(n)
				add(k, cx+int(math.Round(float64(r)*math.Cos(a))), cz+int(math.Round(float64(r)*math.Sin(a))))
			}
		}
		switch i {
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
		out[id] = t
	}
	return out
}
func valid(t Track) bool {
	if t.Items == nil || len(t.Items) > 160 || len([]rune(strings.TrimSpace(t.Title))) < 2 || len([]rune(t.Title)) > 32 || strings.IndexFunc(t.Title, unicode.IsControl) >= 0 {
		return false
	}
	for _, b := range t.Items {
		if b[0] < 0 || b[0] > 5 || b[1] < -47 || b[1] > 47 || b[2] < -37 || b[2] > 37 || (b[1] > -10 && b[1] < 10 && b[2] >= 18 && b[2] <= 33) {
			return false
		}
	}
	return true
}
func collide(x, z *float64, r float64, items [][3]int, vx, vz *float64) {
	for _, b := range items {
		if b[0] < 1 || b[0] > 3 {
			continue
		}
		w, d := 2.5, .4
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
		if len(out) > 5 {
			sort.SliceStable(out[5:], func(i, j int) bool { return out[i+5].Online > out[j+5].Online })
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
