# 🎟️ Ticket Sales & Event Booking System

### Full-Stack Web Application | Brothers IT PLC

A modern event management and ticket booking platform designed to help organizers manage events, sell tickets, and track attendee check-ins. The system is intended to support both online ticket bookings and authorized in-person ticket sales.

**GitHub Repository:** https://github.com/hana-jote/BROTHERS-IT-PLC

---

## 📌 Project Overview

The Ticket Sales & Event Booking System is a web-based application that provides a centralized platform for managing events and ticket sales.

The platform is designed to connect event organizers and attendees while providing administrators and event staff with tools to manage ticket sales, payments, and event attendance.

## ✨ Main Features

The system's target features include:

- **User Authentication:** Registration, login, and role-based access.
- **Event Management:** Create, update, publish, and manage events.
- **Ticket Management:** Create ticket types, set prices, and manage ticket availability.
- **Online Booking:** Browse events and book tickets.
- **Payment Simulation:** Simulate payment success and failure.
- **QR Code Tickets:** Generate electronic tickets with unique QR identifiers.
- **Point of Sale (POS):** Support authorized in-person ticket sales.
- **Ticket Scanning:** Validate tickets and record attendee check-ins.
- **Organizer Dashboard:** Monitor events, sales, and payout requests.
- **Admin Dashboard:** Manage users, organizers, platform activities, and payouts.

*Feature availability depends on the current implementation. See the source code for implemented functionality.*

## 👥 User Roles

| User Role | Description |
|---|---|
| Administrator | Manages the platform, users, organizers, and payouts |
| Organizer | Creates events and manages tickets and sales |
| Attendee | Browses events and purchases tickets |
| POS Staff | Handles in-person ticket sales |
| Scanner | Validates tickets and manages check-ins |

## 🛠️ Technology Stack

### Frontend
- Next.js
- React.js
- TypeScript
- Tailwind CSS
- Lucide React
- React QR Code

### Backend
- Python
- Django
- Django REST Framework

### Database
- PostgreSQL

### Development Tools
- Git & GitHub
- Docker
- Docker Compose
- pnpm
- Node.js

## 🏗️ System Architecture

The application follows a frontend-backend architecture.

1. The frontend provides the user interface.
2. The frontend communicates with the backend through REST APIs.
3. Django handles authentication, permissions, validation, and business logic.
4. PostgreSQL stores application data.
5. The backend returns JSON responses to the frontend.

## 📂 Project Structure

```text
BROTHERS-IT-PLC/
│
├── app/                  # Next.js application pages
│
├── backend/              # Django backend
│
├── components/           # Reusable frontend components
│
├── lib/                  # Shared utilities
│
├── public/               # Static assets
│
├── docker-compose.yml    # PostgreSQL and backend services
│
├── package.json          # Frontend dependencies and scripts
│
├── pnpm-lock.yaml        # Dependency lock file
│
├── next.config.mjs       # Next.js configuration
│
├── tsconfig.json         # TypeScript configuration
│
└── README.md             # Project documentation
```

## ⚙️ Installation and Setup

### Prerequisites

Make sure you have installed:

- Git
- Node.js
- pnpm
- Python 3
- Docker
- Docker Compose

### 1. Clone the Repository

```bash
git clone https://github.com/hana-jote/BROTHERS-IT-PLC.git

cd BROTHERS-IT-PLC
```

### 2. Install Frontend Dependencies

```bash
pnpm install
```

### 3. Run the Frontend

```bash
pnpm dev
```

Open your browser:

http://localhost:3000

### 4. Configure Backend Environment

Create a `.env` file in the project root.

Example configuration:

```env
POSTGRES_PASSWORD=your_local_database_password

DJANGO_SECRET_KEY=your_local_django_secret_key

DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,backend

DJANGO_CSRF_TRUSTED_ORIGINS=http://localhost:8000

CORS_ALLOWED_ORIGINS=http://localhost:3000

PLATFORM_FEE_BASIS_POINTS=500

TICKET_HOLD_MINUTES=15
```

Use your own secure local values. Never commit your real `.env` file or production secrets to GitHub.

### 5. Run Backend and Database with Docker

From the project root:

```bash
docker compose up --build
```

This starts the PostgreSQL database and Django backend services defined in Docker Compose.

Backend address:

http://localhost:8000

To stop the services:

```bash
docker compose down
```

## 🔄 Main System Workflows

### Event Management
- Organizers create events.
- Organizers configure ticket types and prices.
- Events can be published for attendees.

### Online Ticket Booking
- Attendees browse available events.
- Attendees select ticket types and quantities.
- The backend validates ticket availability.
- The booking and simulated payment are processed.
- Successful bookings enable electronic ticket generation.

### Point-of-Sale Sales
- POS staff access assigned events.
- Tickets can be sold through authorized cash transactions.
- Sales are recorded in the system.

### Ticket Validation
- Scanners validate ticket identifiers or QR codes.
- The backend checks ticket validity.
- Successful check-ins are recorded.
- Previously used tickets must not be accepted again.

### Organizer Payouts
- Organizers submit payout requests.
- Administrators review and approve or reject requests.
- Financial transactions are recorded.

## 🔐 Security Considerations

- Role-based access control.
- Backend permission validation.
- Secure handling of authentication credentials.
- Server-side ticket price calculations.
- Environment variables for sensitive configuration.
- Prevention of duplicate ticket check-ins.
- Financial transaction consistency.

## 🧪 Testing

Important areas for testing include:

- User registration and login.
- Role-based permissions.
- Event creation and management.
- Ticket availability and booking.
- Successful and failed simulated payments.
- QR code generation and validation.
- POS sales.
- Duplicate check-in prevention.
- Organizer payout requests.

Testing status should be updated according to actual test results.

## 🚀 Future Improvements

- Real payment gateway integration.
- Email and SMS notifications.
- Advanced sales analytics.
- Improved event reporting.
- Mobile-friendly experience.
- Additional event management features.

## 👨‍💻 Project Information

**Project:** Ticket Sales & Event Booking System

**Organization:** Brothers IT PLC

**Purpose:** Full-Stack Developer Recruitment Assessment

**Repository:** https://github.com/hana-jote/BROTHERS-IT-PLC

---

⭐ Thank you for visiting this project!

Contributions, feedback, and suggestions are welcome.
