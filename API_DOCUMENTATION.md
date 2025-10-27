# King Cobra FreeFire Topup API Documentation

## Overview
This API provides endpoints for managing FreeFire diamond topup orders, user authentication, admin panel, and analytics.

## Base URL
```
http://localhost:3000/api
```

## Authentication
All protected endpoints require JWT authentication via Bearer token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

## Rate Limiting
- General API: 100 requests per 15 minutes per IP
- Authentication: 5 attempts per 15 minutes per IP
- Orders: 10 orders per hour per IP

---

## Authentication Endpoints

### Send OTP
**POST** `/auth/send-otp`

Send OTP to phone number for login/registration.

**Request Body:**
```json
{
  "phone": "9876543210"
}
```

**Response:**
```json
{
  "message": "OTP sent successfully.",
  "userExists": false
}
```

### Verify OTP
**POST** `/auth/verify-otp`

Verify OTP and complete login/registration.

**Request Body:**
```json
{
  "phone": "9876543210",
  "otp": "123456",
  "name": "John Doe" // Required only for new users
}
```

**Response:**
```json
{
  "message": "Login successful!",
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "phone": "9876543210"
  }
}
```

### Get CSRF Token
**GET** `/auth/csrf-token`

Get CSRF token for form submissions.

**Response:**
```json
{
  "csrfToken": "csrf_token_here"
}
```

---

## Order Management Endpoints

### Create Order
**POST** `/orders/create`

Create a new diamond topup order.

**Headers:**
```
Authorization: Bearer <token>
X-CSRF-Token: <csrf_token>
Content-Type: multipart/form-data
```

**Form Data:**
- `productName`: "200 DIAMONDS"
- `amount`: 150
- `userFreeFireUid`: "1234567890"
- `userFreeFireIgn`: "PlayerName"
- `transactionId`: "TXN123456" (optional)
- `screenshot`: File (payment screenshot)

**Response:**
```json
{
  "message": "Order placed successfully! It will be reviewed by an admin.",
  "orderId": "order_id_here"
}
```

---

## User Profile Endpoints

### Get Profile
**GET** `/profile`

Get current user profile information.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "phone": "9876543210",
    "email": "john@example.com",
    "profilePicture": null,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "lastLogin": "2024-01-01T00:00:00.000Z"
  }
}
```

### Update Profile
**PUT** `/profile`

Update user profile information.

**Headers:**
```
Authorization: Bearer <token>
X-CSRF-Token: <csrf_token>
```

**Request Body:**
```json
{
  "name": "John Smith",
  "email": "johnsmith@example.com"
}
```

**Response:**
```json
{
  "message": "Profile updated successfully.",
  "user": { ... }
}
```

---

## User Dashboard Endpoints

### Get Dashboard Data
**GET** `/user/dashboard-data`

Get user's order history and profile data.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "name": "John Doe",
  "phone": "9876543210",
  "orders": [
    {
      "_id": "order_id",
      "productName": "200 DIAMONDS",
      "amount": 150,
      "userFreeFireUid": "1234567890",
      "userFreeFireIgn": "PlayerName",
      "status": "Pending",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Verify FreeFire UID
**POST** `/user/verify-uid`

Verify FreeFire UID and get player name.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "uid": "1234567890"
}
```

**Response:**
```json
{
  "ign": "PlayerName"
}
```

---

## Admin Endpoints

### Admin Login
**POST** `/admin/login`

Authenticate admin user.

**Request Body:**
```json
{
  "username": "admin",
  "password": "admin_password"
}
```

**Response:**
```json
{
  "message": "Admin login successful!",
  "token": "admin_jwt_token"
}
```

### Get Pending Orders
**GET** `/admin/pending-orders`

Get all pending orders for review.

**Headers:**
```
Authorization: Bearer <admin_token>
```

**Response:**
```json
{
  "orders": [
    {
      "_id": "order_id",
      "userId": {
        "name": "John Doe",
        "phone": "9876543210"
      },
      "productName": "200 DIAMONDS",
      "amount": 150,
      "userFreeFireUid": "1234567890",
      "screenshotUrl": "/uploads/screenshot.jpg",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Approve Order
**POST** `/admin/approve-order/:orderId`

Approve a pending order.

**Headers:**
```
Authorization: Bearer <admin_token>
```

**Response:**
```json
{
  "message": "Order has been approved."
}
```

### Reject Order
**POST** `/admin/reject-order/:orderId`

Reject a pending order.

**Headers:**
```
Authorization: Bearer <admin_token>
```

**Response:**
```json
{
  "message": "Order has been rejected."
}
```

### Get All Users
**GET** `/admin/users`

Get all registered users.

**Headers:**
```
Authorization: Bearer <admin_token>
```

**Response:**
```json
[
  {
    "_id": "user_id",
    "name": "John Doe",
    "phone": "9876543210",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### Get User Details
**GET** `/admin/users/:userId`

Get detailed information about a specific user.

**Headers:**
```
Authorization: Bearer <admin_token>
```

**Response:**
```json
{
  "user": { ... },
  "orders": [ ... ]
}
```

---

## Analytics Endpoints

### Get Basic Analytics
**GET** `/admin/analytics`

Get basic analytics data.

**Headers:**
```
Authorization: Bearer <admin_token>
```

**Query Parameters:**
- `timeframe`: "week" | "month" | "all" (default: "month")

**Response:**
```json
{
  "totalRevenue": 15000,
  "orderStats": {
    "pending": 5,
    "approved": 95,
    "rejected": 2
  },
  "newUsers": 25,
  "topProducts": [ ... ],
  "salesOverTime": [ ... ]
}
```

### Get Advanced Analytics
**GET** `/analytics/advanced`

Get comprehensive analytics with detailed metrics.

**Headers:**
```
Authorization: Bearer <admin_token>
```

**Query Parameters:**
- `timeframe`: "week" | "month" | "quarter" | "year" | "all"
- `startDate`: "2024-01-01" (optional)
- `endDate`: "2024-01-31" (optional)

**Response:**
```json
{
  "timeframe": "month",
  "summary": {
    "totalRevenue": 15000,
    "totalOrders": 102,
    "totalUsers": 50,
    "activeUsers": 35,
    "averageOrderValue": 147.06,
    "conversionRate": "204.00"
  },
  "orderStatusBreakdown": { ... },
  "topProducts": [ ... ],
  "geographicDistribution": [ ... ],
  "timeSeries": [ ... ],
  "performance": { ... }
}
```

### Get Real-time Metrics
**GET** `/analytics/realtime`

Get real-time dashboard metrics.

**Headers:**
```
Authorization: Bearer <admin_token>
```

**Response:**
```json
{
  "today": {
    "orders": 5,
    "revenue": 750,
    "approved": 3
  },
  "week": {
    "orders": 25,
    "revenue": 3750
  },
  "month": {
    "orders": 102,
    "revenue": 15000
  },
  "pendingOrders": 8,
  "onlineUsers": 12,
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

---

## Error Responses

All endpoints may return the following error formats:

### Validation Error
```json
{
  "error": "Validation failed",
  "details": [
    {
      "field": "phone",
      "message": "Phone number must be exactly 10 digits"
    }
  ]
}
```

### Authentication Error
```json
{
  "message": "No token, authorization denied."
}
```

### Rate Limit Error
```json
{
  "error": "Too many requests from this IP, please try again later."
}
```

### CSRF Error
```json
{
  "error": "CSRF token validation failed. Please refresh the page and try again."
}
```

### Server Error
```json
{
  "message": "Internal server error."
}
```

---

## WebSocket Events

The API supports real-time updates via Socket.IO.

### Connection
```javascript
const socket = io('http://localhost:3000', {
  auth: {
    token: 'jwt_token_here'
  }
});
```

### Events

#### Order Updates
```javascript
socket.on('order_update', (data) => {
  console.log('Order updated:', data);
  // data: { orderId, status, updatedAt }
});
```

#### Connection Status
```javascript
socket.on('connected', (data) => {
  console.log('Connected:', data);
  // data: { message, userId, isAdmin }
});
```

#### Track Specific Order
```javascript
socket.emit('track_order', orderId);
```

---

## Status Codes

- `200`: Success
- `201`: Created
- `400`: Bad Request (validation errors)
- `401`: Unauthorized (invalid/missing token)
- `403`: Forbidden (CSRF token validation failed)
- `404`: Not Found
- `423`: Locked (account temporarily locked)
- `429`: Too Many Requests (rate limited)
- `500`: Internal Server Error

---

## Environment Variables

Required environment variables:

```env
# Database
MONGO_URI=mongodb://localhost:27017/kingcobra
REDIS_URL=redis://localhost:6379

# Security
JWT_SECRET=your_jwt_secret_here
ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH=hashed_admin_password

# Server
PORT=3000
NODE_ENV=development

# CORS
ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com

# Client URL for Socket.IO
CLIENT_URL=http://localhost:3000
```

---

## File Upload Limits

- **Maximum file size**: 5MB
- **Allowed formats**: JPEG, PNG
- **Storage location**: `public/uploads/`

---

## Rate Limiting Details

- **General API**: 100 requests per 15 minutes
- **Authentication**: 5 attempts per 15 minutes
- **Order creation**: 10 orders per hour
- **Admin endpoints**: 50 requests per 15 minutes

---

## Security Features

- JWT authentication with expiration
- CSRF protection on all forms
- Rate limiting on all endpoints
- Input validation and sanitization
- File upload security checks
- Account lockout after failed attempts
- Secure password hashing for admin
- HTTPS enforcement (recommended)
- Content Security Policy headers