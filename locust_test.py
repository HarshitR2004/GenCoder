import subprocess

tests = [
    {
        "name": "baseline_test",
        "users": 5,
        "spawn_rate": 2,
        "duration": "5m"
    },
    {
        "name": "light_test",
        "users": 10,
        "spawn_rate": 2,
        "duration": "10m"
    },
    {
        "name": "moderate_test",
        "users": 20,
        "spawn_rate": 5,
        "duration": "10m"
    },
    {
        "name": "stress_test",
        "users": 100,
        "spawn_rate": 10,
        "duration": "20m"
    }
]

HOST = "http://localhost:8000" 

for test in tests:
    print(f"Running: {test['name']}")
    subprocess.run([
        "locust", "-f", "locustfile.py", "--headless",
        "-u", str(test["users"]),
        "-r", str(test["spawn_rate"]),
        "--run-time", test["duration"],
        "--host", HOST,
        "--csv", test["name"],
        "--csv-full-history"
    ])
