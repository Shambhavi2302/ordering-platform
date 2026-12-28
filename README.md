Real-Time Ordering Platform

A full-stack cafe/restaurant ordering app. Customers browse a menu and place orders, staff manage a live order board, and everyone sees order status changes in real time without refreshing.
Status: 🚧 In development. See the Roadmap for progress.
Live demo: coming soon · API docs: coming soon
Order board demo
<!-- Replace with a GIF of the staff board updating live -->
Project idea
Small food businesses often juggle phone calls, paper slips, and messaging apps to handle orders. This project is a single app that covers the whole flow:
A customer browses the menu, adds items to a cart, and places an order.
A staff member instantly sees the new order on a live board and moves it through placed → preparing → ready → completed.
The customer watches their order status update live.
An admin manages the menu and users.
I built it to practise the problems real production apps face: authentication and roles, duplicate-request protection, real-time updates with unreliable connections, performance, accessibility, and testing.
Features
Customer
Register, log in, and browse the menu with search, category filters, and pagination
Cart that persists across page reloads
Place orders safely (double-clicks and retries never create duplicate orders)
Order history with live status updates

Staff
Live order board that updates the moment an order arrives
Advance or cancel orders following valid status transitions only

Admin
Create, edit, and delete menu items
Manage user roles

Platform
Role-based access control enforced on the backend
Automatic WebSocket reconnection with missed-update recovery
Keyboard-accessible UI with screen-reader announcements for new orders

Tech stack
LayerTechnologyWhyFrontendReact, TypeScript, Vite, Tailwind CSSFast dev experience, type safetyServer stateTanStack QueryCaching, refetching, optimistic updatesClient stateZustand (or Redux Toolkit)Cart and UI stateBackendNestJS, TypeScriptModular structure, guards, validation, gatewaysDatabasePostgreSQL + PrismaRelational data fits orders and items wellReal-timeSocket.IOBuilt-in reconnection and roomsAuthJWT access token + httpOnly refresh cookie, bcryptSafer token storageTestingJest, React Testing Library, PlaywrightUnit, component, and end-to-endDevOpsDocker, GitHub ActionsReproducible setup, automated checks
Architecture
┌────────────┐   REST (JSON)    ┌─────────────────┐     ┌──────────────┐
│  React app │ ───────────────▶ │  NestJS API     │ ──▶ │  PostgreSQL  │
│  (Vite)    │ ◀─────────────── │  auth / menu /  │ ◀── │  (Prisma)    │
│            │   Socket.IO      │  orders / realtime│   └──────────────┘
└────────────┘ ◀─────────────── └─────────────────┘
<!-- Replace with a proper diagram image later, e.g. docs/architecture.png -->
Key design decisions
Idempotency keys on order creation. Each checkout attempt sends an Idempotency-Key header. A unique constraint on (userId, idempotencyKey) guarantees the same attempt can never create two orders.
Price snapshot on each order item. Menu prices change, but past orders must stay accurate, so priceAtOrder is stored with each item.
Server computes totals. The client never decides what an order costs.
Access token in memory, refresh token in an httpOnly cookie. Reduces exposure to XSS token theft.
Authorization on the backend. Frontend route guards are only for user experience; every protected endpoint checks the role on the server.
Order status state machine. Valid transitions live in one tested file, so invalid moves are impossible.
Missed-event recovery. After a socket reconnects, the client refetches orders updated since it last saw data.
Folder structure
ordering-platform/
├── apps/
│   ├── api/          # NestJS backend (auth, users, menu, orders, realtime)
│   └── web/          # React frontend (feature-based folders)
├── docker-compose.yml
├── .github/workflows/ci.yml
└── README.md
Getting started
Prerequisites
Node.js 20+
Docker (for PostgreSQL)
npm
Run locally
# 1. Clone
git clone https://github.com/<your-username>/ordering-platform.git
cd ordering-platform
 
# 2. Start the database
docker compose up -d
 
# 3. Set up the API
cd apps/api
cp .env.example .env
npm install
npx prisma migrate dev
npx prisma db seed
npm run start:dev
 
# 4. In a new terminal, start the web app
cd apps/web
cp .env.example .env
npm install
npm run dev
The web app runs on http://localhost:5173 and the API on http://localhost:3000.
Demo accounts (after seeding)
RoleEmailPasswordCustomercustomer@example.comChangeMe123!Staffstaff@example.comChangeMe123!Adminadmin@example.comChangeMe123!
Environment variables
apps/api/.env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ordering
JWT_ACCESS_SECRET=change-me
JWT_REFRESH_SECRET=change-me-too
CLIENT_URL=http://localhost:5173
apps/web/.env
VITE_API_URL=http://localhost:3000
API overview
Full interactive docs are available at /api/docs (Swagger) when the API is running.
MethodEndpointAccessDescriptionPOST/auth/registerPublicCreate an accountPOST/auth/loginPublicLog inPOST/auth/refreshCookieGet a new access tokenPOST/auth/logoutAuthenticatedLog outGET/menuPublicList menu items (search, filter, pagination)POST/PATCH/DELETE/menuAdminManage menu itemsPOST/ordersCustomerPlace an order (needs Idempotency-Key)GET/orders/mineCustomerMy order historyGET/ordersStaffAll orders, filterable by statusPATCH/orders/:id/statusStaff / Customer (cancel only)Update order status
Real-time events
EventSent toWhenorder:createdStaff roomA new order is placedorder:updatedStaff room and the order ownerStatus changes
Testing
# API
cd apps/api
npm test            # unit tests
npm run test:e2e    # end-to-end API tests
 
# Web
cd apps/web
npm test
 
# Full browser flow
npx playwright test
Tests focus on the logic that matters most: authentication, order creation (including duplicate keys), the status state machine, role-based access, and the cart and order board components.
Performance
Fill this in after Week 6 with real measurements.
PageMetricBeforeAfterMenuLighthouse Performance (mobile)––MenuLCP––Staff boardLighthouse Performance (mobile)––
What helped most: e.g. route-based code splitting, image lazy loading, memoizing the order board.
Accessibility
Keyboard-navigable cart, modals, and order board
Focus trapping and focus return in dialogs
ARIA live region announces new orders to screen readers
Colour contrast checked with axe
Tested with a screen reader (NVDA / VoiceOver)
Challenges and what I learned
Add entries as you hit problems. These make great interview stories.
Duplicate orders on retry → fixed with idempotency keys and a database unique constraint.
Lost updates after a dropped socket → fixed with reconnect logic and refetching orders since the last seen timestamp.
Add your own...
Roadmap
[ ] Phase 1: Auth, roles, menu CRUD
[ ] Phase 2: Cart and order creation
[ ] Phase 3: Real-time order board
[ ] Phase 4: Performance, accessibility, tests
[ ] Phase 5: CI, deployment, polish
Possible future work
Redis pub/sub so the WebSocket layer scales across multiple server instances
Audit log of status changes
Admin analytics dashboard
PWA with offline menu browsing
Image upload to cloud storage