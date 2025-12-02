# Auth0 Web Application

Node.js Express server-side authentication using Auth0 with RBAC, social login, and account linking.

## Features

### Authentication & Authorization
- ✅ OIDC-based login/logout
- ✅ Session-based authentication
- ✅ JWT Bearer Token API protection
- ✅ RBAC with roles and permissions
- ✅ Social login (Google, Facebook, GitHub)

### Advanced Features
- ✅ App metadata management
- ✅ Automatic account linking
- ✅ Custom claims in tokens
- ✅ Permission-based access control
- ✅ Welcome email templates

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Template Engine**: Handlebars
- **Auth SDKs**:
  - `express-openid-connect` - Session-based auth
  - `express-oauth2-jwt-bearer` - JWT verification

## Project Structure

```
web_app_auth0/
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

## Auth0 Dashboard Configuration

### 1. Application Settings
- **Type**: Regular Web Application
- **Allowed Callback URLs**: `http://localhost:3000/callback`
- **Allowed Logout URLs**: `http://localhost:3000`

### 2. API Configuration
- **Name**: Web App API
- **Identifier**: `https://my-web-app-api.com`
- **RBAC Settings**:
  - ✅ Enable RBAC
  - ✅ Add Permissions in the Access Token

### 3. Permissions
| Permission | Description |
|-----------|-------------|
| `read:premium-data` | Access premium data |
| `read:admin-panel` | Access admin panel |
| `manage:users` | Manage users |

### 4. Roles
| Role | Permissions |
|------|------------|
| **user** | (none) |
| **premium** | `read:premium-data` |
| **admin** | `read:premium-data`, `read:admin-panel`, `manage:users` |

### 5. Social Connections
- Google OAuth2
- Facebook
- GitHub

### 6. Actions (Post Login)

#### Action 1: Add App Metadata to Token
```javascript
exports.onExecutePostLogin = async (event, api) => {
  const namespace = 'https://dev-tpur3cfa8hvcw81z.us.auth0.com';

  if (event.user.app_metadata && event.user.app_metadata.tier) {
    api.idToken.setCustomClaim(`${namespace}tier`, event.user.app_metadata.tier);
  }
};
```

#### Action 2: Auto Account Linking
```javascript
exports.onExecutePostLogin = async (event, api) => {
  if (!event.user.email_verified || event.user.identities.length > 1) {
    return;
  }
  const { ManagementClient } = require('auth0');
  
  const management = new ManagementClient({
    domain: event.request.hostname,
    clientId: event.secrets.AUTH0_M2M_CLIENT_ID,
    clientSecret: event.secrets.AUTH0_M2M_CLIENT_SECRET,
  });
  
  try {
    const users = await management.users.getAll({
      q: `email:"${event.user.email}"`,
      search_engine: 'v3'
    });
    
    const otherUsers = users.data.filter(user => user.user_id !== event.user.user_id);
    
    if (otherUsers.length === 0) {
      return;
    }
    
    const allUsers = [event.user, ...otherUsers];
    const primaryUser = allUsers.sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )[0];
    
    if (primaryUser.user_id !== event.user.user_id) {
      await management.users.link(
        { id: primaryUser.user_id },
        {
          provider: event.user.identities[0].provider,
          user_id: event.user.identities[0].user_id
        }
      );
      
      api.authentication.setPrimaryUser(primaryUser.user_id);
    }
  } catch (error) {
    console.log('Error in account linking:', error.message);
  }
};
```

**Required Secrets**:
- `AUTH0_M2M_CLIENT_ID`
- `AUTH0_M2M_CLIENT_SECRET`

### 7. Email Templates
- Welcome Email (enabled)

## Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables

Create `.env` file:
```bash
AUTH0_SECRET=your-session-secret
AUTH0_ISSUER_BASE_URL=https://your-domain.auth0.com
AUTH0_CLIENT_ID=your-client-id
AUTH0_CLIENT_SECRET=your-client-secret
AUTH0_BASE_URL=http://localhost:3000
AUTH0_AUDIENCE=https://my-web-app-api.com
```

### 3. Run the Application
```bash
npm run start
```

Visit: `http://localhost:3000`

## API Endpoints

### Session-Based Routes
| Route | Auth | Description |
|-------|------|-------------|
| `GET /` | Public | Home page |
| `GET /login` | - | Redirects to Auth0 login |
| `GET /logout` | - | Logs out user |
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
1. **Admin** (full access)
   - All permissions granted
   - Can access all API endpoints

2. **Premium** (limited access)
   - Has `read:premium-data`
   - Cannot access admin endpoints

3. **User** (basic access)
   - No special permissions
   - Only public endpoints

### Test Flow
1. Login with different user accounts
2. Navigate to Dashboard
3. Test API endpoints using the permission testing buttons
4. Observe different responses based on user permissions

## Key Features Demonstrated

### 1. Dual Authentication Modes
- **Session-based**: Dashboard pages using cookies
- **Token-based**: API endpoints using JWT

### 2. RBAC Implementation
- Role assignment in Auth0 Dashboard
- Permission checking in middleware
- Clear 403 Forbidden responses

### 3. Account Linking
- Automatic linking on login
- Based on verified email
- Preserves oldest account as primary

### 4. Error Handling
- Unified error middleware
- Clear error messages for 401/403
- Development vs production modes

## Developer Experience Notes

This project is designed to evaluate Auth0's developer experience across:
- **Setup**: Dashboard configuration complexity
- **Documentation**: SDK and API docs clarity
- **SDKs**: Code quality and ease of use
- **Debugging**: Error messages and logs
- **Monitoring**: Action logs and user management

## Next Steps

Compare with Okta implementation to analyze:
- Setup time and complexity
- Documentation quality
- SDK developer experience
- Debugging and monitoring tools
- Feature parity and differences
