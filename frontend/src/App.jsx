import { useState, useEffect } from "react";

function App() {
  const [users, setUsers] = useState([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const response = await fetch("/api/users");
      if (!response.ok) throw new Error("Request failed");
      setUsers(await response.json());
    } catch (err) {
      setError("Could not load users");
    }
  };

  const add = async () => {
    setError("");
    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!response.ok) {
        const body = await response.json();
        setError(body.error || "Could not add user");
        return;
      }
      setName("");
      await load();
    } catch (err) {
      setError("Could not add user");
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <main>
      <h1>Users</h1>
      <div className="form">
        <input
          value={name}
          placeholder="Enter a name"
          onChange={(event) => setName(event.target.value)}
        />
        <button onClick={add}>Add user</button>
      </div>
      {error && <p className="error">{error}</p>}
      <ul>
        {users.map((user) => (
          <li key={user.id}>{user.name}</li>
        ))}
      </ul>
    </main>
  );
}

export default App;
