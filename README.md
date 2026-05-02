# 🔥 FlameBase — Mini Firebase Clone (SQLite Edition)

No MongoDB needed! Uses **SQLite** — a single file database, zero installation required.

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy env file
cp .env.example .env

# 3. Start the server
npm run dev

# 4. Open your browser
http://localhost:5000
```

That's it! The database file is created automatically at `data/flamebase.db`.

## ✨ Features
- 🔐 Authentication — Register/Login with JWT + bcrypt
- 🗄 Firestore DB — Store JSON documents in collections
- 📦 File Storage — Upload/download files (drag & drop)
- ⚡ Realtime Chat — Socket.IO live chat room
- 🛡 Admin Panel — Manage users, roles, platform stats

## 🛠 Make Yourself Admin

After registering, install the sqlite3 CLI and run:
```bash
# Mac
brew install sqlite3

# Then:
sqlite3 data/flamebase.db "UPDATE users SET role='admin' WHERE email='you@example.com';"
```

Or on Windows, download SQLite tools from https://sqlite.org/download.html

## 📁 Project Structure

```
mini-firebase/
├── client/           # Frontend HTML/CSS/JS
├── server/
│   ├── app.js        # Express + Socket.IO
│   ├── db.js         # SQLite setup (auto-creates tables)
│   ├── routes/       # auth, files, docs, admin
│   └── middleware/   # JWT auth guard
├── data/             # SQLite DB file (auto-created)
├── uploads/          # Uploaded files (auto-created)
└── package.json
```
