package main

import (
	"bytes"
	"encoding/json"
	"math"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestParking(t *testing.T) {
	m := room(layouts["parking"])
	rooms = map[string]*Room{"parking": m}
	players := m.players
	seq = 0

	server := httptest.NewServer(http.HandlerFunc(state))
	defer server.Close()
	tokens := map[string]string{}
	send := func(name, k, a string) ([]Player, []Car) {
		data, _ := json.Marshal(Input{Token: tokens[name], Name: name, Model: int(name[0]-'A') % 7, Paint: []string{"#46291e", "#6280fe", "#zzzzzz"}[int(name[0]-'A')%3], Night: name == "G", K: k, Action: a})
		req, _ := http.NewRequest("POST", server.URL, bytes.NewReader(data))
		req.Header.Set("X-Game", "1")
		resp, err := server.Client().Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer resp.Body.Close()
		var tok string
		var id int
		var ps []Player
		var cs []Car
		result := []any{&tok, &id, &ps, &cs}
		if err = json.NewDecoder(resp.Body).Decode(&result); err != nil {
			t.Fatal(err)
		}
		tokens[name] = tok
		return ps, cs
	}
	step := func(n int) {
		for i := 0; i < n; i++ {
			tick()
		}
	}
	for i := 0; i < 10; i++ {
		send(string(rune('A'+i)), "w", "")
	}
	cars := m.cars
	step(14)
	send("G", "", "")
	send("A", "", "e")
	send("B", "", "e")
	send("C", "", "e")
	ps, cs := send("D", "", "e")
	if len(ps) != 10 || cs[0].Driver != 1 || cs[1].Driver != 2 || cs[2].Driver != 3 || len(cs) != 10 || cs[3].Driver != 4 || cs[3].Model != 3 {
		t.Fatal("occupancy")
	}
	for _, n := range []string{"E", "F", "G", "H", "I", "J"} {
		send(n, "", "e")
	}
	for i, c := range cars {
		if c.Driver != i+1 {
			t.Fatal("driver", i)
		}
	}
	send("D", "", "l")
	_, cs = send("B", "", "v")
	if !cs[3].Lights || !cs[1].Hazard {
		t.Fatal("signals")
	}
	if cs[0].Paint != "#46291e" || cs[1].Paint != "#6280fe" || cs[2].Paint != "" || !cs[6].Lights || cs[0].Lights {
		t.Fatal("paint / time")
	}
	for i, c := range cs {
		if c.Model != i%7 {
			t.Fatal("model", i)
		}
	}
	t.Log("10 cars, 10 drivers, synced lights")
	send("D", "", "e")
	send("A", "w", "")
	step(90)
	send("A", "wdh", "")
	step(30)
	_, cs = send("B", "", "")
	if !cs[0].Drift || cs[0].Vx != cars[0].Vx || cs[0].X != cars[0].X || players[tokens["A"]].Score <= 0 {
		t.Fatal("drift")
	}
	t.Log("drift visible on B")
	send("A", "b", "")
	step(75)
	if math.Hypot(cars[0].Vx, cars[0].Vz) > .01 {
		t.Fatal("stop")
	}
	send("A", "", "e")
	if cars[0].Driver != 0 {
		t.Fatal("exit")
	}
	players[tokens["D"]].X = players[tokens["A"]].X
	players[tokens["D"]].Z = players[tokens["A"]].Z + 1
	send("D", "", "j")
	hit := false
	for _, p := range players {
		if p.HP == 80 {
			hit = true
		}
	}
	if !hit {
		t.Fatal("punch")
	}
	players[tokens["C"]].last = time.Now().Add(-10 * time.Second)
	tick()
	if len(m.cars) != 9 || m.cars[players[tokens["J"]].Car].Driver != 10 {
		t.Fatal("disconnection")
	}
	t.Log("brake, exit, combat, timeout passed")
}

func TestTracks(t *testing.T) {
	for id, layout := range presets() {
		if !valid(layout) {
			t.Fatal(id)
		}
	}
	if valid(Track{"", "Spawn", [][3]int{{1, 0, 24}}}) {
		t.Fatal("spawn")
	}
	a, b := room(layouts["slalom"]), room(layouts["open"])
	a.players["a"] = &Player{ID: 1, Car: -1, Z: 27, last: time.Now()}
	a.cars = []Car{{Z: 24}}
	a.action(a.players["a"], "e")
	if a.cars[0].Driver != 1 || len(b.cars) != 0 {
		t.Fatal("rooms")
	}
	x, z, vx, vz := 0., 1.4, 0., -12.
	collide(&x, &z, 1.18, [][3]int{{1, 0, 0}}, &vx, &vz)
	if vz <= 0 || z < 1.57 {
		t.Fatal("barrier")
	}
}

func TestFlightAndTimer(t *testing.T) {
	m := room(layouts["jump"])
	p := &Player{ID: 1, Car: 0, k: "w", last: time.Now()}
	m.players["test"] = p
	m.cars = []Car{{Driver: 1, X: -4, Z: 24}}
	c := &m.cars[0]
	peak := 0.
	landed := false
	for i := 0; i < 296; i++ {
		m.step()
		if c.Y > peak {
			peak = c.Y
		}
		if peak > 3 && c.Y == 0 {
			landed = true
		}
	}
	t.Logf("peak %.2fm, landed %t, next gate %d, z %.2f", peak, landed, p.Next, c.Z)
	if peak < 4 || !landed || p.Next != 2 {
		t.Fatal("flight")
	}
	now := time.Now()
	p.Next = 0
	p.lapStart = time.Time{}
	cross := func(index, sec int) {
		b := m.gates[index]
		x, z := float64(b[1]), float64(b[2])
		c.X = x + .1
		c.Z = z + .1
		m.timeLap(p, c, x-.1, z-.1, now.Add(time.Duration(sec)*time.Second))
	}
	cross(0, 0)
	cross(2, 1)
	cross(0, 3)
	if p.Laps != 0 || p.Next != 1 {
		t.Fatal("skipped gate")
	}
	for j := 1; j < len(m.gates); j++ {
		cross(j, j+4)
	}
	cross(0, 12)
	if p.Laps != 1 || p.Previous != 12 || p.Best != 12 {
		t.Fatal("lap time")
	}
}
func TestHandbrake(t *testing.T) {
	run := func(key string) float64 {
		m := room(layouts["open"])
		p := &Player{ID: 1, Car: 1, k: key, last: time.Now()}
		m.players["x"] = p
		m.cars = make([]Car, 2)
		m.cars[0].X = 20
		c := &m.cars[1]
		c.Driver = 1
		c.Vz = -18
		for i := 0; i < 35; i++ {
			m.step()
		}
		return math.Abs(c.Vx*math.Cos(c.A) + c.Vz*math.Sin(c.A))
	}
	normal, slide := run("wd"), run("wdh")
	t.Log("lateral m/s", normal, slide)
	if slide < normal*1.6 {
		t.Fatal("insufficient rotation")
	}
}
func TestCityTune(t *testing.T) {
	m := room(layouts["marki"])
	if m.boundX(1188) != 1188 || m.boundZ(-2459) != -2459 || m.boundZ(6100) != 6030 {
		t.Fatal("city bounds")
	}
	x, z, vx, vz := 18.4, 17., 5., 0.
	cityHit(&x, &z, 1.3, &vx, &vz)
	if x >= 18.4 || vx >= 5 {
		t.Fatal("missing shop collision")
	}
	for i := 0; i < 10; i++ {
		p := &Player{ID: i + 1, Car: -1}
		m.spawn(p, i%9)
		c := m.cars[i]
		x, z = c.X, c.Z
		cityHit(&x, &z, 1.3, nil, nil)
		if x != c.X || z != c.Z {
			t.Fatal("spawn inside building", i)
		}
	}
	rooms = map[string]*Room{}
	for _, model := range []int{7, 8} {
		body, _ := json.Marshal(Input{Map: "marki", Name: "Drive", Model: model, Rim: 4, Drop: 6, Wing: true})
		req := httptest.NewRequest("POST", "/state", bytes.NewReader(body))
		req.Header.Set("X-Game", "1")
		w := httptest.NewRecorder()
		state(w, req)
		if w.Code != 200 {
			t.Fatal(w.Code)
		}
	}
	for i, c := range rooms["marki"].cars {
		if c.Model != 7+i || c.Rim != 4 || c.Drop != 6 || !c.Wing {
			t.Fatal("tune")
		}
	}
	if len(rooms["marki"].cars) != 2 {
		t.Fatal("room")
	}
}
func TestDriftStorage(t *testing.T) {
	old, oldkey, oldqueue := endpoint, writeKey, pending
	defer func() { endpoint = old; writeKey = oldkey; pending = oldqueue }()
	pending = map[[2]string]record{}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/rpc/drift_submit" {
			t.Error("wrong rpc")
		}
		var data struct {
			Results    []record
			Credential string
		}
		if json.NewDecoder(r.Body).Decode(&data) != nil || len(data.Results) != 1 || data.Results[0].Points != 70 || data.Credential != "test" {
			t.Error("wrong payload")
		}
		w.WriteHeader(204)
	}))
	defer server.Close()
	endpoint = server.URL + "/tracks"
	writeKey = "test"
	recordDrift("marki", "Pilot", 8, 70)
	recordDrift("marki", "pilot", 8, 62)
	if err := pushScores(); err != nil || len(pending) > 0 {
		t.Fatal(err)
	}
}

func TestMarkiCurb(t *testing.T) {
	for _, p := range [][2]float64{{0, 22}, {1146, -614}, {1418, -479}, {1166, -2494}, {305, 10}, {317, -13}, {190, 202}, {1172, -663}, {1430, -511}, {1133, -2487}} {
		c := Car{X: p[0], Z: p[1]}
		curb(&c, 0, 0)
		if c.X != p[0] || c.Z != p[1] {
			t.Fatal("blocked", p, c)
		}
	}
	c := Car{X: 253, Z: 110, Vx: 8, Vz: -3}
	curb(&c, 240, 120)
	if c.X >= 253 || math.Hypot(c.Vx, c.Vz) >= math.Hypot(8, 3) || math.Hypot(c.Vx, c.Vz) < 1 {
		t.Fatal("edge slide", c)
	}
}

func TestDriveToWarsaw(t *testing.T) {
	raw, _ := files.ReadFile("www/marki.json")
	var data struct{ Drive []int }
	if err := json.Unmarshal(raw, &data); err != nil || len(data.Drive) < 20 {
		t.Fatal("missing route")
	}
	r := data.Drive
	length := 0.
	m := room(layouts["marki"])
	for j := 4; j < len(r); j += 2 {
		x, z := float64(r[j-2]), float64(r[j-1])
		dx, dz := float64(r[j])-x, float64(r[j+1])-z
		n := math.Ceil(math.Hypot(dx, dz))
		length += math.Hypot(dx, dz)
		for i := 1.; i <= n; i++ {
			u, v := x+i/n*dx, z+i/n*dz
			c := Car{X: u, Z: v}
			cityHit(&c.X, &c.Z, 1.3, nil, nil)
			curb(&c, x, z)
			if math.Hypot(m.boundX(c.X)-u, m.boundZ(c.Z)-v) > .01 {
				t.Fatalf("blocked %.1f %.1f -> %.1f %.1f", u, v, c.X, c.Z)
			}
		}
	}
	if length < 8900 || r[len(r)-1] < 5600 {
		t.Fatal(length)
	}
	t.Logf("route %.0f m", length)
}

func TestSprint37(t *testing.T) {
	old := pending
	defer func() { pending = old }()
	pending = map[[2]string]record{}
	p := &Player{Name: "Trial"}
	c := &Car{Z: 22}
	start := time.Unix(7000, 0)
	sprint(p, c, start)
	end := checkpoints[len(checkpoints)-1]
	c.X, c.Z = end.x, end.z
	sprint(p, c, start.Add(time.Minute))
	if p.Laps > 0 {
		t.Fatal("skipped all gates")
	}
	for i, g := range checkpoints {
		c.X, c.Z = g.x, g.z
		sprint(p, c, start.Add(time.Duration(i)*8*time.Second))
	}
	if p.Laps != 1 || pending[[2]string{sprintID, "trial"}].Points != raceScale-int(p.Best*1000) {
		t.Fatal(p)
	}
	c.X, c.Z = pumps[0].x, pumps[0].z
	roadDrive(c, p, 10000)
	if c.Fuel <= 0 {
		t.Fatal("no fuel")
	}
	for i := 0; i < 64; i++ {
		x, z := trafficAt(i, 100000)
		if math.IsNaN(x + z) {
			t.Fatal(i)
		}
	}
}

func TestKaufland(t *testing.T) {
	raw, _ := files.ReadFile("www/marki.json")
	var d struct{ Kau []int }
	if err := json.Unmarshal(raw, &d); err != nil || len(d.Kau) < 10 {
		t.Fatal(err)
	}
	r := d.Kau
	for i := 4; i < len(r); i += 2 {
		x, z := float64(r[i-2]), float64(r[i-1])
		dx, dz := float64(r[i])-x, float64(r[i+1])-z
		n := math.Ceil(math.Hypot(dx, dz))
		for j := 1.; j <= n; j++ {
			u, v := x+j*dx/n, z+j*dz/n
			c := Car{X: u, Z: v}
			cityHit(&c.X, &c.Z, 1.3, nil, nil)
			curb(&c, x, z)
			if math.Hypot(c.X-u, c.Z-v) > .05 {
				t.Fatalf("blocked %.1f %.1f -> %.1f %.1f", u, v, c.X, c.Z)
			}
		}
	}
}
