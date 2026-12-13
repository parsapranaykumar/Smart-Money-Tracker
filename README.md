<div align="center">

# 💰 Smart Money Tracker

**A full-stack personal finance manager to track accounts, spending, budgets and recurring payments.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel&logoColor=white)](https://smart-money-tracker-gsku.vercel.app)
[![API](https://img.shields.io/badge/API-Render-46E3B7?logo=render&logoColor=white)](https://smart-money-tracker-1ggv.onrender.com/api/health)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Node](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)

[Live App](https://smart-money-tracker-gsku.vercel.app) · [API Health Check](https://smart-money-tracker-1ggv.onrender.com/api/health) · [API Spec](docs/openapi.yaml)

</div>

---

## 📑 Table of Contents

1. [Project Description](#-project-description)
2. [Features and Functionality](#-features-and-functionality)
3. [Technologies Used](#-technologies-used)
4. [Application Architecture](#-application-architecture)
5. [Setup and Installation](#-setup-and-installation)
6. [Running the Application](#-running-the-application)
7. [Deployment](#-deployment)
8. [API Overview](#-api-overview)
9. [Testing](#-testing)
10. [AI Development Experience](#-ai-development-experience)
11. [Known Limitations](#-known-limitations)

---

## 📖 Project Description

**Smart Money Tracker** helps people understand where their money goes. Users create accounts such as cash, savings or current, record income and expenses, move money between accounts, set monthly budgets and automate repeating bills. A dashboard and reports turn the data into charts and summaries.

The app follows simple, consistent accounting rules:

- **Income** adds to an account balance and **expenses** subtract from it.
- A **transfer** moves money between two of the user's accounts and is never counted as income or expense.
- **UPI** (Google Pay, PhonePe, Paytm) is treated as a *payment method*, not as a separate balance.
- Editing a transaction reverses its old effect and applies the new one. Deleting reverses it.

---

## ✨ Features and Functionality

| Area | What you can do |
|---|---|
| 🔐 **Authentication** | Register and log in with JWT-based sessions; passwords are hashed with bcrypt |
| 🏦 **Accounts** | Create cash, savings, current and other accounts with opening balances and live balances |
| 💸 **Transactions** | Add, edit and delete income, expenses and transfers with category, method (cash / UPI / bank), notes and reference |
| 🔎 **Search and filters** | Search by text; filter by type, method, category, account and date range; sort and paginate |
| 📊 **Dashboard** | Balance overview and charts of income versus spending |
| 🎯 **Budgets** | Set category budgets and get a warning when spending approaches or passes the limit |
| 🔁 **Recurring payments** | Schedule repeating transactions; a background job creates them automatically, without duplicates |
| 📈 **Reports** | Summary reports and a downloadable PDF |
| 📥 **CSV import / export** | Import with a preview step before confirming; export all transactions to CSV |
| 🧾 **Receipts** | Attach JPG, PNG or WebP receipts (max 5 MB) to a transaction; only the owner can view them |
| 🛡️ **Validation and security** | Request validation with Zod, per-user data isolation, CORS allow-list |

---

## 🧰 Technologies Used

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Material UI, React Router, Axios, Recharts |
| **Backend** | Node.js, Express 4, Mongoose, JSON Web Tokens, bcryptjs, Zod, Multer, PDFKit, CORS, dotenv |
| **Database** | MongoDB (local or MongoDB Atlas) |
| **Testing** | Jest, Supertest, mongodb-memory-server |
| **Hosting** | Vercel (frontend), Render (backend), MongoDB Atlas (database) |
| **Tooling** | Git and GitHub, npm, Postman / PowerShell for API checks |

---

## 🏗️ Application Architecture

The app is a classic three-tier MERN application. The React client is a static site, and it talks to a REST API that stores data in MongoDB.

```mermaid
flowchart LR
    U([👤 User's browser]) -->|HTTPS| C[React + Vite client<br/>Vercel]
    C -->|REST + JWT<br/>VITE_API_URL| A[Express API<br/>Render]
    A -->|Mongoose| D[(MongoDB Atlas)]
    A --- J[⏱ Recurring job<br/>runs at startup and hourly]
    A --- F[🧾 Receipt files<br/>UPLOAD_DIR]
    J --> D
```

### Folder structure

```
Smart-Money-Tracker/
├── client/                      React frontend (Vercel)
│   ├── src/
│   │   ├── pages/               Auth, Dashboard, Transactions, Accounts, More
│   │   ├── context/Auth.jsx     Login state
│   │   └── services/api.js      Axios instance (reads VITE_API_URL)
│   └── vercel.json              Rewrites all routes to index.html
├── server/                      Express backend (Render)
│   ├── src/
│   │   ├── app.js               Express app, CORS allow-list, routes
│   │   ├── server.js            DB connection and server start
│   │   ├── routes/              REST endpoints
│   │   ├── models/              User, Account, Transaction, Budget, Recurring
│   │   ├── services/            financeService (all balance changes), recurringService
│   │   ├── jobs/                recurringJob (startup + hourly)
│   │   ├── middleware/          JWT auth, error handler
│   │   ├── validators/          Zod schemas
│   │   └── utils/csv.js         CSV parsing and export
│   └── tests/                   csv.test.js, api.test.js
├── docs/                        openapi.yaml, API.md
└── render.yaml                  Render deployment blueprint
```

### Key design decisions

- **One place for money logic.** Every balance change goes through `financeService.js`, so accounts stay consistent when transactions are added, edited or deleted. With MongoDB Atlas it uses multi-document transactions, and on standalone MongoDB it falls back to non-transactional updates.
- **No duplicate recurring entries.** Each occurrence gets the key `<recurringId>:<YYYY-MM-DD>` in a unique sparse index, so restarts and repeated runs cannot create the same transaction twice.
- **Private receipts.** Files are stored under `UPLOAD_DIR/<userId>/` with random names, only the file name is saved in the database, and files are served only to their owner.

---

## 🛠️ Setup and Installation

### Prerequisites

- [Node.js](https://nodejs.org) 18 or newer, and npm
- [Git](https://git-scm.com)
- A MongoDB database: local MongoDB or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Clone the repository

```bash
git clone https://github.com/parsapranaykumar/Smart-Money-Tracker.git
cd Smart-Money-Tracker
```

### 2. Configure the backend

```bash
cd server
cp .env.example .env        # Windows PowerShell: copy .env.example .env
npm install
```

Open `server/.env` and set the values:

| Variable | Description |
|---|---|
| `MONGODB_URI` | MongoDB connection string, e.g. `mongodb://127.0.0.1:27017/smart-money-tracker` or your Atlas URI |
| `JWT_SECRET` | A long random string used to sign login tokens (required) |
| `CLIENT_URL` | Frontend address(es) allowed by CORS, comma separated, no trailing slash. Local: `http://localhost:5173` |
| `PORT` | Server port (default `5000`) |
| `UPLOAD_DIR` | Folder for receipt uploads (default `uploads`) |

> 🔒 Never commit your real `.env` file. It is already listed in `.gitignore`.

### 3. Configure the frontend

```bash
cd ../client
cp .env.example .env
npm install
```

`client/.env` needs one value:

```
VITE_API_URL=http://localhost:5000/api
```

---

## ▶️ Running the Application

The frontend and backend are separate apps, so use **two terminals**.

**Terminal 1: backend**

```bash
cd server
npm run dev
```

You should see `API up`. Check it at http://localhost:5000/api/health, which returns `{"ok":true}`.

**Terminal 2: frontend**

```bash
cd client
npm run dev
```

Open **http://localhost:5173**, create an account and start adding transactions.

### Useful scripts

| Location | Command | Purpose |
|---|---|---|
| `server` | `npm run dev` | Start the API with auto-restart |
| `server` | `npm start` | Start the API (production) |
| `server` | `npm test` | Run the test suite |
| `client` | `npm run dev` | Start the Vite dev server |
| `client` | `npm run build` | Build the production site into `dist/` |

---

## 🚀 Deployment

Deploy the **backend first**, then the frontend, then connect them.

**1. MongoDB Atlas**
Create a database user and, under *Network Access*, allow `0.0.0.0/0` so the hosted server can connect.

**2. Backend on Render**
Create a Web Service from this repo (or use `render.yaml`) with Root Directory `server`, Build Command `npm install`, Start Command `npm start`, and the environment variables `MONGODB_URI`, `JWT_SECRET` and `CLIENT_URL`. Verify `/api/health`.

**3. Frontend on Vercel**
Import the repo with Root Directory `client`, Preset Vite, Output Directory `dist`, and the environment variable `VITE_API_URL=https://<your-render-service>.onrender.com/api`. Redeploy after changing it, because Vite reads variables at build time.

**4. Connect them**
Set `CLIENT_URL` on Render to the exact Vercel URL, with no trailing slash.

> The backend must run on a long-lived host such as Render. It keeps a database connection open and runs an hourly background job, which do not work in Vercel's serverless functions.

---

## 🔌 API Overview

All routes are under `/api` and need a JWT `Authorization: Bearer <token>` header, except auth and health. The full specification is in [`docs/openapi.yaml`](docs/openapi.yaml).

| Resource | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login` |
| Health | `GET /health` |
| Accounts | `GET/POST /accounts`, `DELETE /accounts/:id` |
| Transactions | `GET/POST /transactions`, `PUT/DELETE /transactions/:id` (query: `search, type, method, category, account, from, to, sort, page, limit`) |
| Receipts | `POST/GET /transactions/:id/receipt` |
| Dashboard | `GET /dashboard` |
| Budgets | `GET/POST/PUT/DELETE /budgets` |
| Recurring | `GET/POST/PUT/DELETE /recurring`, `POST /recurring/process` |
| Reports | `GET /reports` |
| CSV | `GET /export/csv`, `POST /import/preview`, `POST /import/confirm` |

CSV import columns: `date, description, amount, type` and optionally `category, method, reference`.

---

## 🧪 Testing

```bash
cd server
npm test
```

- `tests/csv.test.js`: unit tests for CSV parsing and export.
- `tests/api.test.js`: Supertest integration tests covering authentication, balances, transfers, edit and delete, data isolation, search, budget warnings, CSV, PDF and recurring idempotency. It uses `MONGODB_URI_TEST` if set, otherwise mongodb-memory-server, which downloads a MongoDB binary on first run and needs internet access.

---

## 🤖 AI Development Experience

### How I used Code0

I used **Code0**, an AI coding assistant, as a development partner for this project. I treated it like a pair programmer: I described what the app needed, Code0 generated the code, and I reviewed it, ran it and corrected it. The architecture decisions about money handling, data ownership and deployment were checked against my own understanding of the requirements before I accepted them.

My general workflow was:

1. Describe the feature and its rules in plain language.
2. Let Code0 generate a first version.
3. Read the code, run it locally against MongoDB and test the endpoints and screens.
4. Fix problems and repeat.

### Specific tasks where Code0 helped

**1. Planning the architecture and accounting rules**
Code0 helped turn the idea into a structure: separate `client` and `server` apps, a REST API under `/api`, and the money rules in one service. The key rule, that every balance change goes through `financeService.js` with edit meaning *reverse the old effect then apply the new one*, came out of this planning. The model files and the folder layout in this repository reflect that plan.

**2. Building the Express API, Mongoose models and validation**
Code0 generated the Express routes, the Mongoose models (`User`, `Account`, `Transaction`, `Budget`, `Recurring`), the Zod validation schemas and the JWT authentication middleware. I checked the auth flow, the per-user data isolation and the error handling by calling the endpoints myself.

**3. Recurring transactions, CSV import/export and receipt uploads**
Code0 implemented the hourly recurring job with a unique-key approach to prevent duplicates, the CSV import with a preview step, and the Multer-based receipt upload that stores files per user. These were the trickiest parts, so I tested restarts, repeated runs and bad input.

**4. Building the React interface**
Code0 produced the React pages (login and register, dashboard with charts, transactions with search and filters, accounts, and the budgets / recurring / reports screens) using Material UI and Recharts, connected to the API through an Axios service.

**5. Writing the test suite**
Code0 wrote the Jest unit tests for CSV handling and the Supertest integration tests for the API. The CSV unit tests passed in the original build environment. The integration tests are written but still need to be run on a machine with internet access to download the in-memory MongoDB.

### Deployment help from a second AI assistant

When the deployed site opened but could not talk to the backend, I used a separate AI assistant, Claude, to troubleshoot the deployment. It helped me find that the frontend was still pointing at `localhost`, set up the CORS allow-list, add `vercel.json` for route rewrites, add startup checks for required environment variables, and split hosting between Render (API) and Vercel (client).

### What I learned

- How a React frontend, an Express API and MongoDB fit together, and how environment variables differ between local and hosted setups.
- Why CORS exists, and why a backend with a database connection and a background job needs a long-running host rather than serverless functions.
- That AI-generated code needs review and testing: I verified behaviour by running the app and checking real requests and responses, not by trusting the generated code.

---



## 🔭 Future Improvements

- Run and extend the automated tests, including frontend tests.
- Store receipts in cloud object storage.
- Add refresh tokens and rate limiting on authentication routes.
- Add multi-currency support and shared accounts.

---

<div align="center">

Made with ❤️ using React, Node.js and MongoDB

</div>
