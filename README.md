# Horse Haven — Advanced Horse Care Management System

A full-stack horse stable and healthcare management project built with **MongoDB, Express, React, Node.js, and React Native (Expo)**. The website and mobile app use the same backend API and database.

This version extends the original owner dashboard with three role-based workspaces:

- **Admin** — platform overview, users and role management, horses and appointments.
- **Owner** — horse profiles, health records, appointments, nutrition, training, expenses, inventory, reminders and the optional AI assistant.
- **Veterinarian** — assigned appointments, owner/horse context, visit notes and completion status.

## Feature list

### Shared platform
- JWT login and registration; passwords are hashed with bcrypt.
- Roles: `ADMIN`, `OWNER`, `VET`.
- Protected API routes enforce roles on the server. Owners can access only their own stable records; veterinarians can access assigned visits; admins have platform-wide oversight.
- Account activation/blocking by admins.

### Owner workspace
- Horse profiles with breed, sex, date of birth, colour, weight, photo URL and notes.
- Health/care records for vaccination, medication, vet checks, dental, farrier and deworming, including next-due dates.
- Appointments with optional active-veterinarian assignment.
- Feeding plans: food, amount, unit, frequency, feeding time and notes.
- Training log: activity, date, duration, intensity, distance, trainer and notes.
- Expenses: amount, category, date, payment status, vendor and optional horse.
- Inventory: stock quantity, reorder threshold, supplier and expiry date.
- In-app reminders for due care, upcoming appointments and low-stock supplies.
- Optional retrieval-augmented AI assistant grounded in a small horse-care reference library.

### Admin workspace
- Platform summary: user/owner/vet counts, horses, care records, upcoming appointments, recorded expenses and low-stock count.
- Search/view users and change user role or active status.
- View registered horses and appointments.

### Veterinarian workspace
- List appointments assigned to the signed-in vet.
- View relevant owner and horse details.
- Save clinical visit notes and update appointment status.
- View the horse list connected to assigned visits.

### Mobile application
- Expo React Native client with SecureStore token persistence.
- Role-aware screens for Owner, Admin and Veterinarian.
- Owner mobile screens for horses, care records, appointments, nutrition, training, expenses, inventory, reminders and AI assistant.
- Admin mobile overview/user role management and Vet assigned-visit desk.

## Project structure

```text
horse-care-mern/
├── backend/       # Express API, MongoDB models, controllers and seed script
├── web/           # Responsive React + Vite website
├── mobile/        # React Native app powered by Expo
└── README.md
```

---

# 1. Requirements

- Node.js 22.13 or newer (also suitable for the configured Expo SDK).
- npm.
- MongoDB Community Server locally, or a MongoDB Atlas connection string.
- Android Studio + Android SDK for Android emulator testing, or Expo Go on a physical phone.
- For the optional AI assistant: an OpenAI API key with access to the selected chat and embedding models.

Check versions:

```bash
node -v
npm -v
mongosh --version
```

# 2. Start MongoDB

On Ubuntu:

```bash
sudo systemctl start mongod
sudo systemctl status mongod
sudo systemctl enable mongod
```

The app creates `horse_care_db` and its collections on the first database write. You do not need to create it manually.

# 3. Start the backend API

Open terminal 1 from the project root:

```bash
cd backend
npm install
cp .env.example .env
```

Set values in `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/horse_care_db
JWT_SECRET=replace_with_a_long_random_private_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Optional AI assistant configuration:
OPENAI_API_KEY=
OPENAI_CHAT_MODEL=gpt-4.1-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
```

Generate a random JWT secret on Ubuntu/Linux:

```bash
openssl rand -hex 64
```

Start the API:

```bash
npm run dev
```

Check the API in a browser:

```text
http://localhost:5000/api/health
```

Expected response:

```json
{"success":true,"message":"Horse Care API is running."}
```

## Seed demo data

In a second terminal:

```bash
cd backend
npm run seed
```

Seed creates three demo users and sample stable data. It also backfills missing role/active fields for accounts from the earlier version. **Running the seed script resets the passwords of the three demo accounts below to the listed development passwords.** It does not delete other users' records.

| Role | Email | Password |
|---|---|---|
| Owner | `demo@horsecare.com` | `HorseCare@123` |
| Admin | `admin@horsecare.com` | `HorseAdmin@123` |
| Veterinarian | `vet@horsecare.com` | `HorseVet@123` |

These are development-only credentials. Change them and rotate `JWT_SECRET` before deploying anywhere public. Public registration always creates an `OWNER`; an admin must promote an account to `VET` or `ADMIN`.

# 4. Start the React web app

Open terminal 2:

```bash
cd web
npm install
cp .env.example .env
npm run dev
```

Open:

```text
http://localhost:5173
```

The default API URL is `http://localhost:5000/api`. To change it, set `VITE_API_URL` in `web/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

The web layout adapts to desktop, tablet and phone widths. Use the Admin and Vet demo accounts to open their dedicated workspaces.

# 5. Start the React Native mobile app

Keep the backend running. Open terminal 3:

```bash
cd mobile
npm install
npx expo install --fix
```

Set `EXPO_PUBLIC_API_URL` in `mobile/.env`:

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api
```

Choose the API URL for the device:

| Device | API URL |
|---|---|
| Android Studio emulator | `http://10.0.2.2:5000/api` |
| iOS simulator on the same Mac | `http://localhost:5000/api` |
| Physical Android/iPhone | `http://YOUR_COMPUTER_LAN_IP:5000/api` |

For a physical phone, connect it and the computer to the same Wi-Fi. On Ubuntu, find the computer LAN address with `hostname -I`. Do not use `localhost` from a physical phone; it refers to the phone itself.

Start Expo:

```bash
npx expo start
```

Press `a` to open an Android emulator, or scan the QR code with Expo Go. After changing the environment URL, restart Expo with:

```bash
npx expo start -c
```

# 6. Optional AI Horse Care Assistant (LangChain + RAG)

The AI assistant is optional. The rest of the platform works without an OpenAI key. To enable it:

1. Add a valid `OPENAI_API_KEY` to `backend/.env`.
2. Keep the LangChain dependencies installed with the backend (`@langchain/classic`, `@langchain/core`, `@langchain/openai`).
3. Restart the backend and open **AI care assistant** from the Owner workspace.

How it works:

1. The app embeds the owner's question with `OpenAIEmbeddings`.
2. LangChain's in-memory vector store retrieves up to three relevant entries from the built-in horse-care reference notes.
3. `ChatOpenAI` generates a context-grounded educational answer and returns the retrieved source titles.

The vector store is in memory and is rebuilt after a backend restart; the reference corpus is intentionally small and bundled with the source. This is a learning/demo RAG implementation, not a production medical knowledge system. The assistant must not diagnose, prescribe medicine or calculate drug doses. Contact an equine veterinarian for symptoms or emergencies.

Useful official docs:

- [LangChain JS documentation](https://docs.langchain.com/oss/javascript/langchain/overview)
- [LangChain OpenAI integrations](https://docs.langchain.com/oss/javascript/integrations/chat/openai)
- [Expo documentation](https://docs.expo.dev/)

# 7. Main API routes

All endpoints are prefixed by `/api`. Protected routes require:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

| Role | Method | Endpoint | Purpose |
|---|---|---|---|
| Public | GET | `/health` | API health check |
| Public | POST | `/auth/register` | Register an Owner account |
| Public | POST | `/auth/login` | Sign in |
| Signed-in | GET | `/auth/me` | Current user profile |
| Owner | GET/POST | `/horses` | List/create horses |
| Owner | PUT/DELETE | `/horses/:id` | Update/delete horse |
| Owner | GET/POST | `/care-records` | List/create care records |
| Owner | PUT/DELETE | `/care-records/:id` | Update/delete care record |
| Owner | GET/POST | `/appointments` | List/create appointments |
| Owner | PUT/DELETE | `/appointments/:id` | Update/delete appointment |
| Owner | GET | `/dashboard` | Owner dashboard summary |
| Owner | GET/POST | `/feeding-plans` | List/create feeding plans |
| Owner | PUT/DELETE | `/feeding-plans/:id` | Update/delete feeding plan |
| Owner | GET/POST | `/training-sessions` | List/create training sessions |
| Owner | PUT/DELETE | `/training-sessions/:id` | Update/delete training session |
| Owner | GET/POST | `/expenses` | List/create expenses |
| Owner | PUT/DELETE | `/expenses/:id` | Update/delete expense |
| Owner | GET/POST | `/inventory` | List/create inventory items |
| Owner | PUT/DELETE | `/inventory/:id` | Update/delete inventory item |
| Owner | GET | `/reminders` | Due care, appointments and low-stock reminders |
| Owner | GET | `/directory/vets` | List active veterinarians for appointment assignment |
| Owner | POST | `/assistant/ask` | Ask the optional RAG assistant |
| Admin | GET | `/admin/overview` | Platform totals and recent activity |
| Admin | GET | `/admin/users` | List/search users |
| Admin | PATCH | `/admin/users/:id` | Change user role or active status |
| Admin | GET | `/admin/horses` | View registered horses |
| Admin | GET | `/admin/appointments` | View platform appointments |
| Vet | GET | `/vet/overview` | Assigned visit summary |
| Vet | GET | `/vet/appointments` | List assigned appointments |
| Vet | PATCH | `/vet/appointments/:id` | Save vet notes/change visit status |
| Vet | GET | `/vet/horses` | List horses connected to assigned visits |
| Vet | GET | `/vet/horses/:horseId/records` | Read health records for an assigned horse |

# 8. Notes and production hardening

- The seed credentials and local development CORS defaults are for development only.
- Before deployment, set `NODE_ENV=production`, configure `CLIENT_URL` with the exact web origin(s), use a strong private `JWT_SECRET`, and change demo passwords.
- Use HTTPS, database backups, request rate limiting, structured logging and a production file-storage service before using real customer or veterinary data.
- The current reminder module provides in-app reminders when requested; it does not send push notifications, SMS or email.
- Horse photo URLs are stored as profile references. Upload processing/storage is not bundled.
- GPS tracking requires a compatible GPS device and its provider API; no live tracker hardware integration is bundled.
- Admin has platform oversight and user/role management; the veterinarian can only see horses associated with appointments assigned to that account.

# 9. Troubleshooting

**MongoDB connection refused**

```bash
sudo systemctl status mongod
sudo systemctl start mongod
```

**Port 5000 is already in use**

Stop the existing server process, or change `PORT` in `backend/.env` and update both client API URLs.

**Mobile app cannot connect to API**

Check `EXPO_PUBLIC_API_URL`, use `10.0.2.2` for the Android emulator, and use the computer's LAN IP for a physical phone. Restart Expo with `npx expo start -c` after changing `.env`.

**AI assistant says it is not configured**

Add `OPENAI_API_KEY` to `backend/.env`, check that the key can access the configured model names, and restart the backend. Without an API key, the normal Horse Haven features still work.
