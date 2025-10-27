# 🧪 King Cobra FreeFire Topup - Comprehensive Testing Guide

## Table of Contents
- [Phase 1: Pre-Deployment Setup](#phase-1-pre-deployment-setup)
- [Phase 2: Functional Testing](#phase-2-functional-testing)
- [Phase 3: Admin Panel Testing](#phase-3-admin-panel-testing)
- [Phase 4: Security Testing](#phase-4-security-testing)
- [Phase 5: Performance Testing](#phase-5-performance-testing)
- [Phase 6: UI/UX Testing](#phase-6-uiux-testing)
- [Phase 7: Error Handling Testing](#phase-7-error-handling-testing)
- [Phase 8: Integration Testing](#phase-8-integration-testing)
- [Phase 9: Browser Compatibility](#phase-9-browser-compatibility)
- [Phase 10: Monitoring & Logs](#phase-10-monitoring--logs)
- [Testing Checklist Summary](#testing-checklist-summary)
- [Testing Tools Recommended](#testing-tools-recommended)
- [Common Issues to Watch For](#common-issues-to-watch-for)

---

## Phase 1: Pre-Deployment Setup

### 1. Environment Setup

```bash
# Install dependencies
npm install

# Set up environment variables (.env file)
MONGO_URI=mongodb://localhost:27017/kingcobra_test
REDIS_URL=redis://localhost:6379
JWT_SECRET=your_test_jwt_secret
ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH=your_hashed_password
PORT=3000
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000
CLIENT_URL=http://localhost:3000

# Start MongoDB and Redis
# Make sure both services are running

# Start the application
npm start
```

### 2. Basic Connectivity Tests

```bash
# Test if server is running
curl http://localhost:3000

# Test database connection
curl http://localhost:3000/api/admin/analytics

# Check logs for any startup errors
tail -f logs/all.log
```

---

## Phase 2: Functional Testing

### 3. User Registration & Authentication

#### Test Case 1: New User Registration
1. **Navigate to**: `http://localhost:3000/login`
2. **Enter phone number**: `9876543210`
3. **Click "Send OTP"**
4. **Expected**:
   - Success message: "OTP sent successfully"
   - User exists flag: `false`
   - Check console/logs for OTP (in development mode)

#### Test Case 2: OTP Verification
1. **Enter OTP**: Check logs for the actual OTP
2. **Enter name**: `Test User`
3. **Click "Verify & Continue"**
4. **Expected**:
   - Redirect to dashboard
   - JWT token stored in localStorage
   - Welcome notification logged

#### Test Case 3: Existing User Login
1. **Repeat steps 1-2 with same phone number**
2. **Expected**:
   - User exists flag: `true`
   - No name field required
   - Successful login without name input

#### Test Case 4: Invalid Phone Number
1. **Enter**: `12345` (too short)
2. **Expected**: Error message "Phone number must be exactly 10 digits"

#### Test Case 5: Invalid OTP
1. **Enter wrong OTP**: `000000`
2. **Expected**: Error message "Invalid OTP"

---

### 4. Product Purchase Flow

#### Test Case 6: Product Selection & Modal
1. **Navigate to**: `http://localhost:3000/`
2. **Click "Buy Now"** on any product
3. **Expected**:
   - Purchase modal opens
   - Product details populated correctly
   - Form fields visible

#### Test Case 7: UID Verification
1. **Enter FreeFire UID**: `1234567890`
2. **Click "Verify"**
3. **Expected**:
   - API call to external service
   - IGN field populated or error shown

#### Test Case 8: Form Validation
1. **Leave required fields empty**
2. **Try to submit**
3. **Expected**:
   - Real-time validation errors
   - Form prevents submission

#### Test Case 9: File Upload
1. **Select a valid image file** (< 5MB, JPEG/PNG)
2. **Expected**:
   - File name displayed
   - No validation errors

#### Test Case 10: Order Submission
1. **Fill all required fields**
2. **Upload payment screenshot**
3. **Submit order**
4. **Expected**:
   - Loading spinner during submission
   - Success message
   - Order confirmation notification
   - Modal closes
   - Dashboard updates with new order

---

### 5. Dashboard Testing

#### Test Case 11: Order History
1. **Navigate to**: `http://localhost:3000/dashboard`
2. **Expected**:
   - User name displayed
   - Order history table populated
   - Correct order details shown

#### Test Case 12: Profile Management
1. **Access profile section** (if implemented)
2. **Update profile information**
3. **Expected**:
   - Profile updates saved
   - Validation works correctly

---

## Phase 3: Admin Panel Testing

### 6. Admin Authentication

#### Test Case 13: Admin Login
1. **Navigate to**: `http://localhost:3000/admin`
2. **Enter credentials**:
   - Username: `admin`
   - Password: Your admin password
3. **Expected**:
   - Successful login
   - Redirect to admin dashboard
   - Admin token in sessionStorage

#### Test Case 14: Invalid Admin Login
1. **Enter wrong credentials**
2. **Expected**: Error message "Invalid credentials"

---

### 7. Order Management

#### Test Case 15: View Pending Orders
1. **Navigate to**: `http://localhost:3000/admin/dashboard`
2. **Expected**:
   - Pending orders displayed
   - Order details correct
   - Action buttons visible

#### Test Case 16: Approve Order
1. **Click "Complete Order"** on a pending order
2. **Confirm action**
3. **Expected**:
   - Order status changes to "Approved"
   - Success message
   - Real-time notification sent
   - Email/SMS notification logged

#### Test Case 17: Reject Order
1. **Click "Reject"** on a pending order
2. **Expected**:
   - Order status changes to "Rejected"
   - Status update notification sent

---

### 8. Analytics Testing

#### Test Case 18: Basic Analytics
1. **Navigate to**: `http://localhost:3000/admin/analytics`
2. **Expected**:
   - KPI cards populated
   - Charts render correctly
   - Data loads from cache

#### Test Case 19: Advanced Analytics
1. **Test different timeframes**: week, month, year
2. **Expected**:
   - Data updates correctly
   - Performance metrics calculated
   - Geographic data displayed

#### Test Case 20: User Management
1. **Navigate to**: `http://localhost:3000/admin/users`
2. **Expected**:
   - User list displayed
   - Search functionality works
   - User details accessible

---

## Phase 4: Security Testing

### 9. Rate Limiting

#### Test Case 21: API Rate Limiting
```bash
# Test auth endpoint rate limiting
for i in {1..6}; do
  curl -X POST http://localhost:3000/api/auth/send-otp \
    -H "Content-Type: application/json" \
    -d '{"phone":"9876543210"}'
done
```
**Expected**: 429 status code after 5 attempts

#### Test Case 22: CSRF Protection
1. **Try to submit form without CSRF token**
2. **Expected**: 403 Forbidden error

---

### 10. Input Validation

#### Test Case 23: SQL Injection Attempts
```bash
curl -X POST http://localhost:3000/api/orders/create \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "productName=200 DIAMONDS'; DROP TABLE users; --"
```
**Expected**: Validation error, no database damage

#### Test Case 24: XSS Attempts
1. **Try to inject script tags in form fields**
2. **Expected**: Input sanitized, no script execution

---

## Phase 5: Performance Testing

### 11. Load Testing

#### Test Case 25: Concurrent Users
```bash
# Use tools like Apache Bench or Artillery
ab -n 100 -c 10 http://localhost:3000/
```
**Expected**: Response times under 500ms

#### Test Case 26: Database Performance
1. **Create multiple test orders**
2. **Check query performance in MongoDB**
3. **Expected**: Queries complete within acceptable time

---

## Phase 6: UI/UX Testing

### 12. Responsive Design

#### Test Case 27: Mobile Responsiveness
1. **Test on different screen sizes**
2. **Use browser dev tools device emulation**
3. **Expected**:
   - Layout adapts correctly
   - Touch interactions work
   - Text readable on small screens

#### Test Case 28: Dark Mode
1. **Click theme toggle button**
2. **Expected**:
   - Theme changes immediately
   - Preference saved in localStorage
   - All elements styled correctly

---

### 13. Real-time Features

#### Test Case 29: WebSocket Connection
1. **Open browser developer tools**
2. **Check Network tab for WebSocket connection**
3. **Expected**: Successful WebSocket handshake

#### Test Case 30: Real-time Notifications
1. **Place an order**
2. **Have admin approve it**
3. **Expected**:
   - Real-time status update
   - Toast notification appears
   - Order status changes without refresh

---

## Phase 7: Error Handling Testing

### 14. Error Scenarios

#### Test Case 31: Network Errors
1. **Disconnect internet during API call**
2. **Expected**: Graceful error handling, user feedback

#### Test Case 32: Server Errors
1. **Stop MongoDB service**
2. **Try to access database-dependent features**
3. **Expected**: Proper error messages, no crashes

#### Test Case 33: File Upload Errors
1. **Try to upload file > 5MB**
2. **Expected**: Clear error message

---

## Phase 8: Integration Testing

### 15. End-to-End Flows

#### Test Case 34: Complete User Journey
1. **User registration** → OTP verification → Dashboard
2. **Product selection** → Order placement → Payment upload
3. **Admin review** → Order approval → User notification
4. **Expected**: Seamless flow, no broken links or errors

#### Test Case 35: Admin Workflow
1. **Admin login** → View pending orders → Process orders
2. **Check analytics** → View user details → Manage system
3. **Expected**: All admin functions work correctly

---

## Phase 9: Browser Compatibility

### 16. Cross-Browser Testing

#### Test Case 36: Different Browsers
1. **Test on Chrome, Firefox, Safari, Edge**
2. **Expected**:
   - Consistent behavior
   - All features work
   - UI renders correctly

---

## Phase 10: Monitoring & Logs

### 17. Logging Verification

#### Test Case 37: Log Analysis
```bash
# Check application logs
tail -f logs/all.log

# Check error logs
tail -f logs/error.log

# Verify log rotation and cleanup
ls -la logs/
```
**Expected**: Proper log entries for all actions

---

## Testing Checklist Summary

### Pre-Testing Setup
- [ ] Environment variables configured
- [ ] Database and Redis running
- [ ] Dependencies installed
- [ ] Application starts without errors

### Core Functionality
- [ ] User registration and login
- [ ] OTP verification
- [ ] Product selection and ordering
- [ ] File upload and validation
- [ ] Order processing and status updates
- [ ] Dashboard functionality

### Admin Features
- [ ] Admin authentication
- [ ] Order management (approve/reject)
- [ ] Analytics dashboard
- [ ] User management
- [ ] Real-time notifications

### Security
- [ ] Rate limiting works
- [ ] CSRF protection active
- [ ] Input validation prevents attacks
- [ ] File upload security

### Performance
- [ ] Page load times acceptable
- [ ] API response times < 500ms
- [ ] Database queries optimized
- [ ] Caching working correctly

### UI/UX
- [ ] Responsive design on all devices
- [ ] Dark mode functionality
- [ ] Loading states and feedback
- [ ] Error messages clear and helpful

### Real-time Features
- [ ] WebSocket connections stable
- [ ] Live order tracking works
- [ ] Notifications sent correctly

### Error Handling
- [ ] Graceful error handling
- [ ] User-friendly error messages
- [ ] Logging captures all errors
- [ ] Recovery mechanisms work

---

## Testing Tools Recommended

1. **Postman/Insomnia**: API testing
2. **Browser DevTools**: Network, Console, Application tabs
3. **MongoDB Compass**: Database verification
4. **Redis CLI**: Cache verification
5. **Lighthouse**: Performance auditing
6. **BrowserStack**: Cross-browser testing
7. **Apache Bench/siege**: Load testing
8. **Selenium**: Automated UI testing

---

## Common Issues to Watch For

1. **CORS errors**: Check ALLOWED_ORIGINS
2. **JWT token expiration**: Implement token refresh
3. **File upload failures**: Check file permissions
4. **WebSocket disconnections**: Implement reconnection logic
5. **Cache inconsistencies**: Clear cache during testing
6. **Database connection issues**: Check connection strings
7. **Rate limiting blocks**: Use different IPs for testing

---

## Quick Test Commands

```bash
# Health check
curl http://localhost:3000

# Test API endpoints
curl -X GET http://localhost:3000/api/admin/analytics \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

# Test rate limiting
for i in {1..6}; do curl -X POST http://localhost:3000/api/auth/send-otp -H "Content-Type: application/json" -d '{"phone":"9876543210"}'; done

# Check logs
tail -f logs/all.log
tail -f logs/error.log

# Database check
mongosh --eval "db.orders.count()" kingcobra_test
redis-cli ping
```

---

## Performance Benchmarks

- **Page Load Time**: < 3 seconds
- **API Response Time**: < 500ms
- **Database Query Time**: < 100ms
- **Image Load Time**: < 2 seconds
- **WebSocket Latency**: < 100ms

---

## Success Criteria

✅ **All test cases pass**  
✅ **No critical security vulnerabilities**  
✅ **Performance meets benchmarks**  
✅ **UI works on all target devices**  
✅ **Error handling is graceful**  
✅ **Logs are clean and informative**  
✅ **Real-time features work reliably**  

---

*This comprehensive testing guide ensures your King Cobra FreeFire Topup website is thoroughly tested before deployment. Follow the phases sequentially and use the checklist to track progress.*