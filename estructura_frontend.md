src/
├── components/
│   ├── common/              # Componentes base reutilizables
│   │   ├── Button/
│   │   ├── Card/
│   │   ├── Modal/
│   │   ├── Table/
│   │   ├── Form/
│   │   ├── Input/
│   │   └── Chart/
│   │
│   ├── layout/              # Componentes de layout
│   │   ├── Navbar/
│   │   ├── Sidebar/
│   │   ├── Header/
│   │   └── Layout/
│   │
│   ├── dashboard/           # Componentes específicos del dashboard
│   │   ├── MetricCard/      # Reutilizable para diferentes métricas
│   │   ├── StatsWidget/     # Widget configurable por rol
│   │   └── QuickActions/    # Acciones rápidas por rol
│   │
│   ├── business/            # Componentes de lógica de negocio
│   │   ├── ProductList/
│   │   ├── SaleForm/
│   │   ├── CustomerCard/
│   │   └── InventoryStatus/
│   │
│   └── auth/                # Componentes de autenticación
│       ├── ProtectedRoute/
│       ├── RoleGuard/       # Nuevo: Control por roles
│       └── AuthProvider/    # Context de autenticación
│
├── hooks/                   # Custom hooks reutilizables
│   ├── useAuth.js
│   ├── useRole.js
│   ├── useApi.js
│   └── useDashboard.js
│
├── contexts/                # Contextos globales
│   ├── AuthContext.js
│   ├── RoleContext.js
│   └── ThemeContext.js
│
├── utils/                   # Utilities y helpers
│   ├── rolePermissions.js   # Definición de permisos
│   ├── apiHelpers.js
│   └── constants.js
│
└── pages/
    ├── admin/               # Páginas específicas por rol
    ├── owner/
    └── employee/
