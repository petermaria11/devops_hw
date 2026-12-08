# Hello World (DevOps beadandó)

Egyszerű Node.js HTTP szerver, monitoringgal (Prometheus + Grafana).

| Útvonal | Leírás |
|---|---|
| `GET /` | `Hello World!` |
| `GET /health` | Állapotellenőrzés |
| `GET /metrics` | Prometheus metrikák |
| `GET /error` | Szándékos 500-as hiba (demó) |
| `GET /slow` | Lassú válasz, alapból 3 mp (demó) |

## Futtatás

```bash
npm install
npm start
npm test
```

## Docker és monitoring

```bash
docker compose up --build
```

| Szolgáltatás | Cím |
|---|---|
| Alkalmazás | http://localhost:3000 |
| Prometheus | http://localhost:9090 (Status → Targets) |
| Grafana | http://localhost:3001 (admin / admin), dashboard: "Hello World alkalmazás" |

Forgalom generálása a dashboardhoz (PowerShell):

```powershell
1..50 | ForEach-Object { curl.exe -s http://localhost:3000/ | Out-Null }
1..20 | ForEach-Object { curl.exe -s http://localhost:3000/error | Out-Null }
1..5  | ForEach-Object { curl.exe -s http://localhost:3000/slow | Out-Null }
```

Leállítás: `docker compose down` (adatok megtartása), `docker compose down -v` (törléssel).
