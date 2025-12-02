# Okta Web Application

Node.js Express server-side authentication using Okta with RBAC, social login, and account linking.

## Features

### Authentication & Authorization
- ✅ OIDC-based login/logout
- ✅ Session-based authentication
- ✅ JWT Bearer Token API protection
- ✅ RBAC with groups and permissions
- ✅ Social login (Google IdP)

### Advanced Features
- ✅ User profile custom attributes (tier)
- ✅ Automatic account linking (IdP → Okta)
- ✅ Custom claims in tokens
- ✅ Permission-based access control
- ✅ Group-based permission assignment

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Template Engine**: Handlebars
- **Auth SDKs**:
  - `@okta/oidc-middleware` v5.5.0 - Session-based auth
  - `@okta/jwt-verifier` - JWT verification

## Project Structure

```
web_app_okta/
├── routes/
│   ├── router.js      # Central router entry point
│   ├── index.js       # Home page routes
│   ├── dashboard.js   # Protected dashboard routes
│   └── api.js         # Protected API endpoints
├── views/
│   ├── layouts/
│   │   └── main.hbs   # Main layout
│   ├── index.hbs      # Home page view
│   └── dashboard.hbs  # Dashboard view
├── server.js          # Express server configuration
├── .env               # Environment variables
├── package.json       # Dependencies
└── README.md          # Project documentation
```

## Okta Admin Console Configuration

### 1. Application Settings

**Applications → Create App Integration**
- **Sign-in method**: OIDC - OpenID Connect
- **Application type**: Web Application
- **App integration name**: Web App

**General Settings:**
- **Sign-in redirect URIs**: `http://localhost:8080/authorization-code/callback`
- **Sign-out redirect URIs**: `http://localhost:8080`
- **Controlled access**: Allow everyone in your organization to access

**Important**: Save the **Client ID** and **Client Secret**

### 2. Authorization Server (API Configuration)

**Security → API → Authorization Servers → Create Authorization Server**

**Basic Settings:**
- **Name**: Web App API
- **Audience**: `https://my-web-app-api.com`
- **Description**: API for web application with RBAC

**Scopes:**
| Scope | Description | Default |
|-------|-------------|---------|
| `openid` | OpenID Connect scope | ✅ |
| `profile` | User profile information | ✅ |
| `email` | User email address | ✅ |
| `read:premium-data` | Access premium data | ❌ |
| `read:admin-panel` | Access admin panel | ❌ |
| `manage:users` | Manage users | ❌ |

**Access Policy:**
1. Create new policy: "Web App Access Policy"
2. Add rule: "Allow All Users"
   - IF: Any user
   - THEN: Grant access to scopes

### 3. Groups (Okta's RBAC)

**Directory → Groups → Add Group**

| Group Name | Description | Permissions Mapping |
|-----------|-------------|---------------------|
| **user** | Basic users | (none) |
| **premium** | Premium tier users | `read:premium-data` |
| **admin** | Administrators | `read:premium-data`, `read:admin-panel`, `manage:users` |

**Assign Users to Groups:**
1. Go to **Directory → People**
2. Select user → **Groups** tab → **Assign to Groups**

### 4. Custom Claims

**Security → API → Authorization Servers → [Web App API] → Claims → Add Claim**

#### Claim 1: Permissions (Group-Based)
```
Name: permissions
Include in token type: Access Token, Always
Value type: Expression
Value: Arrays.flatten(
  isMemberOfGroupName("admin") ?
    {"read:premium-data", "read:admin-panel", "manage:users"} :
  isMemberOfGroupName("premium") ?
    {"read:premium-data"} :
  {}
)
Include in: Any scope
```

#### Claim 2: Tier (User Metadata)
```
Name: tier
Include in token type: ID Token, Always
Value type: Expression
Value: user.tier != null ? user.tier : "user"
Include in: Any scope
```

**Note**: The `tier` attribute must be added to the User Profile first (see step 6).

### 5. Social Identity Provider (Google)

**Security → Identity Providers → Add Identity Provider → Google**

**Google IdP Configuration:**
1. **Name**: Google
2. **Client ID**: [From Google Cloud Console]
3. **Client Secret**: [From Google Cloud Console]
4. **Scopes**: `openid`, `profile`, `email`

**Authentication Settings:**
- **IdP username**: `idpuser.email`
- **Match against**: Okta Username
- **Account link policy**: ✅ Enable automatic linking
- **If no match is found**: Create new user (JIT)

**Routing Rule:**
1. Go to **Security → Identity Providers → Routing Rules**
2. Create rule to allow Google IdP for your application
3. Set priority higher than default rule

### 6. User Profile Custom Attributes

**Directory → Profile Editor → User (default) → Add Attribute**

**Tier Attribute:**
```
Display name: Tier
Variable name: tier
Data type: string
Attribute length: 1 to 50
Description: User tier level (user, premium, admin)
```

**Assign tier to users:**
1. **Directory → People** → Select user
2. **Profile** tab → **Edit**
3. Set **Tier**: `premium` or `user`

### 7. Self-Service Registration

**Security → User Profile Policies → Web App Okta Policy**

**Enrollment tab:**
- ✅ Enable self-service registration
- **Identifier**: Username only
- **Email field**: Map to username
- **Profile attributes**: Collect first name, last name

### 8. Email Customization (Optional)

**Note**: Email customization is available in Okta but was not configured for this comparison project.

**Available at**: **Customizations → Emails & SMS**
- Customize registration confirmation email
- Customize password reset email
- Configure email sender and branding
- ⚠️ **Requires Okta email service configuration**

## Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables

Create `.env` file:
```bash
# Okta Domain and Authorization Server
OKTA_ISSUER=https://your-okta-domain.okta.com/oauth2/your-auth-server-id

# Application credentials from Okta Dashboard
OKTA_CLIENT_ID=your-okta-client-id
OKTA_CLIENT_SECRET=your-okta-client-secret

# Application settings
OKTA_BASE_URL=http://localhost:8080
SESSION_SECRET=a-long-random-string-for-session-encryption

# Okta API Configuration (Audience from Authorization Server)
OKTA_AUDIENCE=https://my-web-app-api.com
```

### 3. Run the Application
```bash
npm run start
```

Visit: `http://localhost:8080`

## API Endpoints

### Session-Based Routes
| Route | Auth | Description |
|-------|------|-------------|
| `GET /` | Public | Home page |
| `GET /login` | - | Redirects to Okta login |
| `GET /logout` | - | Logs out user (revokes tokens + clears Okta session) |
| `GET /dashboard` | Required | User dashboard |

### JWT-Protected API Routes
| Route | Permission | Description |
|-------|-----------|-------------|
| `GET /api/public-data` | (none) | Public API |
| `GET /api/premium-data` | `read:premium-data` | Premium content |
| `GET /api/admin-panel` | `read:admin-panel` | Admin panel |
| `GET /api/users` | `manage:users` | User management |

## Testing RBAC

### Test Users

Create three test users with different group memberships:

1. **Admin User** (full access)
   - Member of **admin** group
   - Gets all three permissions via Custom Claim
   - Can access all API endpoints

2. **Premium User** (limited access)
   - Member of **premium** group
   - Gets `read:premium-data` permission
   - Cannot access admin endpoints

3. **Basic User** (minimal access)
   - Member of **user** group
   - No special permissions
   - Only public endpoints

### Test Flow
1. Login with different user accounts
2. Navigate to Dashboard
3. Test API endpoints using the permission testing buttons
4. Observe different responses based on user group membership

## Key Features Demonstrated

### 1. Dual Authentication Modes
- **Session-based**: Dashboard pages using cookies + `express-session`
- **Token-based**: API endpoints using JWT + `@okta/jwt-verifier`

### 2. RBAC Implementation via Groups
- Group assignment in Okta Admin Console
- Custom Claims map groups to permissions using Expression Language
- Permission checking in middleware
- Clear 403 Forbidden responses with detailed error messages

### 3. Account Linking (Unidirectional)
- Automatic linking when logging in via Google IdP
- Links Google account to existing Okta account with same email
- ⚠️ **Limitation**: Only works IdP → Okta, not Okta → IdP
- For full bidirectional linking, would need Registration Inline Hook

### 4. Logout Implementation
- Uses `oidc.forceLogoutAndRevoke()` SDK method
- Revokes access and refresh tokens
- Clears local session
- Redirects to Okta logout endpoint to clear Okta session
- Finally redirects back to application

### 5. Custom Claims with Expression Language
- Dynamic permission assignment based on group membership
- User profile attributes (tier) included in tokens
- No code required, pure configuration
