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
	players, cars := m.players, &m.cars
	seq = 0
	*cars = [3]Car{{X: -4, Z: 24}, {Z: 24}, {X: 4, Z: 24}}
	server := httptest.NewServer(http.HandlerFunc(state))
	defer server.Close()
	tokens := map[string]string{}
	send := func(name, k, a string) ([]Player, []Car) {
		data, _ := json.Marshal(Input{Token: tokens[name], Name: name, K: k, Action: a})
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
	step(14)
	send("G", "", "")
	send("A", "", "e")
	send("B", "", "e")
	send("C", "", "e")
	ps, cs := send("D", "", "e")
	if len(ps) != 10 || cs[0].Driver != 1 || cs[1].Driver != 2 || cs[2].Driver != 3 || players[tokens["D"]].Car >= 0 {
		t.Fatal("occupancy")
	}
	t.Log("10 sessions, 3 drivers, duplicate entry refused")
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
	if cars[2].Driver != 0 {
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
	a.action(a.players["a"], "e")
	if a.cars[1].Driver != 1 || b.cars[1].Driver != 0 {
		t.Fatal("rooms")
	}
	x, z, vx, vz := 0., 1.4, 0., -12.
	collide(&x, &z, 1.18, [][3]int{{1, 0, 0}}, &vx, &vz)
	if vz <= 0 || z < 1.57 {
		t.Fatal("barrier")
	}
}
