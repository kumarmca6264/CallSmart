# CallSmart - Smart Phonebook Search Engine

CallSmart is a modern, responsive full-stack web application designed for managing, searching, and organizing contacts with speed and aesthetic excellence. It features real-time search suggestions, favorited speed-dial lists, tags, and streamlined contact administration.

---

## 🚀 Key Features

* **High-Performance Search**: Instant, case-insensitive, partial-match filtering across names, phone numbers, emails, companies, and tags.
* **Responsive Across All Devices**: Designed edge-to-edge for mobile, tablet, and desktop views (featuring automatic header text-hiding and overflow-x scrollable tables).
* **CSV Export & CSV/Excel Import**: 
  * Export contacts directly as standard `.csv` file format.
  * Import large contact lists via `.csv`, `.xlsx`, or `.xls` bulk upload pipelines.
* **Premium Dark Mode**: Seamless theme switching (Light/Dark mode) with user preference persistence.
* **Favorites Directory**: Dedicated, quick-access view to manage speed-dials.
* **Security & Authentication**: JWT-based user login and registration with validation checks.

---

## 🛠️ Tech Stack

### Frontend
* **Core**: React.js, Vite
* **Styling**: Tailwind CSS
* **Icons**: Lucide React
* **Router**: React Router DOM (v6)
* **API Client**: Axios

### Backend
* **Runtime**: Node.js, Express.js
* **Database**: MongoDB (via Mongoose)
* **File Parser**: Multer, SheetJS (XLSX), CSV-Parser
* **Authentication**: JSON Web Tokens (JWT), BcryptJS

---

## 📁 Project Structure

```text
CallSmart/
├── backend/
│   ├── middleware/      # Auth security filters
│   ├── models/          # MongoDB schemas (User, Contact)
│   ├── routes/          # API endpoints (Auth, Contacts)
│   ├── server.js        # Express application setup
│   └── .env             # Server & DB credentials (git-ignored)
├── frontend/
│   ├── src/
│   │   ├── components/  # Shared layouts (Navbar)
│   │   ├── context/     # Auth Context provider
│   │   ├── pages/       # Page components (Dashboard, Details, Auth)
│   │   └── api.js       # Axios base instance
│   ├── tailwind.config.js
│   └── vite.config.js
└── README.md            # Project documentation
```

---

## ⚙️ Installation & Setup

### Prerequisites
* **Node.js** (v20+)
* **MongoDB** (running locally on port `27017` or MongoDB Atlas URI)

### 1. Clone the repository
```bash
git clone https://github.com/kumarmca6264/CallSmart.git
cd CallSmart
```

### 2. Backend Setup
1. Navigate to the backend directory and install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Create a `.env` file in the `backend/` directory:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/phonebook
   JWT_SECRET=your_jwt_secret_key_here
   ```
3. Start the backend development server:
   ```bash
   npm run dev
   ```

### 3. Frontend Setup
1. Navigate to the frontend directory and install dependencies:
   ```bash
   cd ../frontend
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

---

## 📝 License
Distributed under the MIT License.
