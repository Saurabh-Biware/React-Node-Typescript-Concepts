/**
 * Advanced MongoDB E-commerce Catalog System
 * Demonstrates all NoSQL concepts: Schema Design, Sharding, Indexing, 
 * Aggregation, CAP Theorem, Security, Temporal & Geospatial Data
 */

// =====================================================
// 1. SCHEMA DESIGN - Document-Based Optimization
// =====================================================

// Products Collection - Denormalized for read performance
const productSchema = {
  _id: ObjectId(),
  sku: "LAPTOP-PRO-001",
  name: "MacBook Pro 16-inch",
  slug: "macbook-pro-16-inch",
  
  // Category hierarchy - embedded for fast access
  category: {
    primary: "Electronics",
    secondary: "Computers",
    tertiary: "Laptops",
    path: ["Electronics", "Computers", "Laptops"],
    categoryId: ObjectId("category_id")
  },
  
  // Product details - embedded document
  details: {
    brand: "Apple",
    model: "MacBook Pro",
    description: "Powerful laptop for professionals",
    specifications: {
      processor: "M2 Pro chip",
      memory: "16GB unified memory",
      storage: "512GB SSD",
      display: "16.2-inch Liquid Retina XDR",
      ports: ["Thunderbolt 4", "HDMI", "MagSafe 3"]
    },
    dimensions: {
      width: 35.57,
      height: 1.68,
      depth: 24.81,
      weight: 2.15,
      unit: "cm"
    }
  },
  
  // Pricing with temporal tracking
  pricing: {
    current: {
      price: 2499.00,
      currency: "USD",
      effectiveDate: new Date(),
      discountPercent: 0
    },
    history: [
      {
        price: 2599.00,
        currency: "USD",
        effectiveDate: new Date("2023-01-01"),
        endDate: new Date("2023-12-31"),
        reason: "Launch price"
      }
    ]
  },
  
  // Inventory with geospatial distribution
  inventory: {
    totalStock: 150,
    reserved: 25,
    available: 125,
    warehouses: [
      {
        warehouseId: ObjectId("warehouse_1"),
        location: {
          type: "Point",
          coordinates: [-122.4194, 37.7749] // San Francisco
        },
        stock: 75,
        address: "123 Tech Street, San Francisco, CA"
      },
      {
        warehouseId: ObjectId("warehouse_2"),
        location: {
          type: "Point",
          coordinates: [-74.0060, 40.7128] // New York
        },
        stock: 50,
        address: "456 Commerce Ave, New York, NY"
      }
    ]
  },
  
  // Embedded reviews for performance (denormalized)
  reviews: {
    summary: {
      totalReviews: 1247,
      averageRating: 4.6,
      ratingDistribution: {
        5: 856,
        4: 298,
        3: 67,
        2: 18,
        1: 8
      }
    },
    recent: [
      {
        reviewId: ObjectId(),
        userId: ObjectId("user_123"),
        userName: "TechReviewer",
        rating: 5,
        title: "Excellent performance",
        comment: "Best laptop I've ever owned. Lightning fast!",
        helpful: 45,
        verified: true,
        createdAt: new Date("2024-01-15"),
        sentiment: "positive"
      },
      {
        reviewId: ObjectId(),
        userId: ObjectId("user_456"),
        userName: "PowerUser",
        rating: 4,
        title: "Great but expensive",
        comment: "Amazing build quality but quite pricey.",
        helpful: 23,
        verified: true,
        createdAt: new Date("2024-01-10"),
        sentiment: "mixed"
      }
    ]
  },
  
  // SEO and search optimization
  searchTerms: ["macbook", "laptop", "apple", "pro", "m2", "16-inch"],
  tags: ["premium", "professional", "creative", "development"],
  
  // Temporal data
  timestamps: {
    createdAt: new Date("2023-01-01"),
    updatedAt: new Date(),
    publishedAt: new Date("2023-01-15"),
    lastPriceUpdate: new Date()
  },
  
  // Status and flags
  status: "active",
  featured: true,
  newArrival: false,
  onSale: false,
  
  // Sharding key for horizontal scaling
  shardKey: "LAPTOP-PRO-001"
};

// =====================================================
// 2. SHARDING & PARTITIONING STRATEGY
// =====================================================

// Enable sharding on the database
db.runCommand({ enableSharding: "ecommerce" });

// Shard the products collection by category and sku (compound key)
// This prevents hotspots and ensures even distribution
db.runCommand({
  shardCollection: "ecommerce.products",
  key: { "category.primary": 1, sku: 1 }
});

// Shard reviews collection by userId to distribute user activity
db.runCommand({
  shardCollection: "ecommerce.reviews",
  key: { userId: "hashed" } // Hashed sharding for even distribution
});

// Shard orders by customerId and date for temporal partitioning
db.runCommand({
  shardCollection: "ecommerce.orders",
  key: { customerId: 1, orderDate: 1 }
});

// =====================================================
// 3. INDEXING STRATEGY FOR PERFORMANCE
// =====================================================

// Compound indexes for common query patterns
db.products.createIndex({ 
  "category.primary": 1, 
  "category.secondary": 1, 
  status: 1 
});

// Text index for full-text search
db.products.createIndex({
  name: "text",
  "details.description": "text",
  searchTerms: "text",
  tags: "text"
}, {
  weights: {
    name: 10,
    searchTerms: 5,
    tags: 3,
    "details.description": 1
  }
});

// Geospatial index for location-based queries
db.products.createIndex({ "inventory.warehouses.location": "2dsphere" });

// Sparse index for featured products
db.products.createIndex({ featured: 1 }, { sparse: true });

// TTL index for temporary data (e.g., cart items)
db.cartItems.createIndex({ createdAt: 1 }, { expireAfterSeconds: 604800 }); // 7 days

// Partial index for active products only
db.products.createIndex(
  { "pricing.current.price": 1 },
  { partialFilterExpression: { status: "active" } }
);

// =====================================================
// 4. AGGREGATION PIPELINES FOR SEARCH & FILTERING
// =====================================================

// Advanced product search with faceted filtering
const searchAndFilterPipeline = [
  // Stage 1: Match basic criteria
  {
    $match: {
      $and: [
        { status: "active" },
        { $text: { $search: "laptop apple" } },
        { "pricing.current.price": { $gte: 1000, $lte: 3000 } }
      ]
    }
  },
  
  // Stage 2: Add computed fields
  {
    $addFields: {
      score: { $meta: "textScore" },
      discountedPrice: {
        $multiply: [
          "$pricing.current.price",
          { $subtract: [1, { $divide: ["$pricing.current.discountPercent", 100] }] }
        ]
      },
      inStock: { $gt: ["$inventory.available", 0] },
      avgRating: "$reviews.summary.averageRating"
    }
  },
  
  // Stage 3: Faceted aggregation for filters
  {
    $facet: {
      // Main results
      products: [
        { $sort: { score: { $meta: "textScore" }, avgRating: -1 } },
        { $skip: 0 },
        { $limit: 20 },
        {
          $project: {
            _id: 1,
            sku: 1,
            name: 1,
            slug: 1,
            "category.primary": 1,
            "category.secondary": 1,
            "details.brand": 1,
            "pricing.current.price": 1,
            discountedPrice: 1,
            "inventory.available": 1,
            inStock: 1,
            "reviews.summary.averageRating": 1,
            "reviews.summary.totalReviews": 1,
            score: 1,
            featured: 1
          }
        }
      ],
      
      // Brand facets
      brands: [
        { $group: { _id: "$details.brand", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ],
      
      // Category facets
      categories: [
        { $group: { _id: "$category.secondary", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ],
      
      // Price range facets
      priceRanges: [
        {
          $bucket: {
            groupBy: "$pricing.current.price",
            boundaries: [0, 500, 1000, 1500, 2000, 3000, 5000],
            default: "5000+",
            output: { count: { $sum: 1 } }
          }
        }
      ],
      
      // Rating facets
      ratings: [
        {
          $bucket: {
            groupBy: "$reviews.summary.averageRating",
            boundaries: [0, 2, 3, 4, 4.5, 5],
            default: "unrated",
            output: { count: { $sum: 1 } }
          }
        }
      ],
      
      // Availability facets
      availability: [
        {
          $group: {
            _id: { $cond: [{ $gt: ["$inventory.available", 0] }, "in_stock", "out_of_stock"] },
            count: { $sum: 1 }
          }
        }
      ],
      
      // Total count for pagination
      totalCount: [{ $count: "total" }]
    }
  }
];

// Geospatial search for nearby products
const nearbyProductsPipeline = [
  {
    $geoNear: {
      near: {
        type: "Point",
        coordinates: [-122.4194, 37.7749] // User location
      },
      distanceField: "distance",
      maxDistance: 50000, // 50km
      spherical: true,
      query: { status: "active", "inventory.available": { $gt: 0 } }
    }
  },
  {
    $unwind: "$inventory.warehouses"
  },
  {
    $match: {
      "inventory.warehouses.stock": { $gt: 0 }
    }
  },
  {
    $group: {
      _id: "$_id",
      product: { $first: "$$ROOT" },
      nearestWarehouse: { $first: "$inventory.warehouses" },
      minDistance: { $min: "$distance" }
    }
  },
  {
    $sort: { minDistance: 1 }
  },
  {
    $limit: 10
  }
];

// Real-time analytics aggregation
const analyticsPipeline = [
  {
    $match: {
      "timestamps.createdAt": {
        $gte: new Date(new Date().setDate(new Date().getDate() - 30))
      }
    }
  },
  {
    $facet: {
      // Sales by category
      categoryStats: [
        {
          $group: {
            _id: "$category.primary",
            totalProducts: { $sum: 1 },
            avgPrice: { $avg: "$pricing.current.price" },
            totalReviews: { $sum: "$reviews.summary.totalReviews" },
            avgRating: { $avg: "$reviews.summary.averageRating" }
          }
        },
        { $sort: { totalProducts: -1 } }
      ],
      
      // Inventory alerts
      lowStockAlerts: [
        {
          $match: { "inventory.available": { $lt: 10 } }
        },
        {
          $project: {
            sku: 1,
            name: 1,
            "inventory.available": 1,
            "category.primary": 1
          }
        }
      ],
      
      // Price trends
      priceTrends: [
        {
          $group: {
            _id: {
              category: "$category.primary",
              priceRange: {
                $switch: {
                  branches: [
                    { case: { $lt: ["$pricing.current.price", 100] }, then: "budget" },
                    { case: { $lt: ["$pricing.current.price", 500] }, then: "mid-range" },
                    { case: { $lt: ["$pricing.current.price", 1000] }, then: "premium" }
                  ],
                  default: "luxury"
                }
              }
            },
            count: { $sum: 1 },
            avgPrice: { $avg: "$pricing.current.price" }
          }
        }
      ]
    }
  }
];

// =====================================================
// 5. CAP THEOREM IMPLEMENTATION
// =====================================================

// Read Preference Configuration for Availability vs Consistency
const readPreferences = {
  // Strong consistency - read from primary only
  strongConsistency: { readPreference: "primary" },
  
  // Eventual consistency - read from secondaries for better availability
  eventualConsistency: { readPreference: "secondaryPreferred" },
  
  // Nearest read for geographically distributed apps
  nearestRead: { readPreference: "nearest" }
};

// Write Concern Configuration
const writeConcerns = {
  // Acknowledged write (default)
  acknowledged: { w: 1, j: true },
  
  // Majority write for critical data
  majority: { w: "majority", j: true, wtimeout: 5000 },
  
  // Fast write for non-critical data
  unacknowledged: { w: 0 }
};

// =====================================================
// 6. SECURITY & COMPLIANCE
// =====================================================

// Role-Based Access Control (RBAC)
db.createRole({
  role: "ecommerceReadOnly",
  privileges: [
    {
      resource: { db: "ecommerce", collection: "products" },
      actions: ["find", "listIndexes"]
    },
    {
      resource: { db: "ecommerce", collection: "categories" },
      actions: ["find"]
    }
  ],
  roles: []
});

db.createRole({
  role: "ecommerceManager",
  privileges: [
    {
      resource: { db: "ecommerce", collection: "" },
      actions: ["find", "insert", "update", "remove", "createIndex"]
    }
  ],
  roles: ["ecommerceReadOnly"]
});

// Create users with specific roles
db.createUser({
  user: "catalogViewer",
  pwd: "securePassword123",
  roles: ["ecommerceReadOnly"]
});

db.createUser({
  user: "catalogManager",
  pwd: "managerPassword456",
  roles: ["ecommerceManager"]
});

// Field-level encryption for sensitive data
const encryptionSchema = {
  "ecommerce.customers": {
    encryptMetadata: {
      keyId: [UUID("12345678-1234-1234-1234-123456789012")]
    },
    properties: {
      email: {
        encrypt: {
          bsonType: "string",
          algorithm: "AEAD_AES_256_CBC_HMAC_SHA_512-Deterministic"
        }
      },
      phone: {
        encrypt: {
          bsonType: "string",
          algorithm: "AEAD_AES_256_CBC_HMAC_SHA_512-Random"
        }
      }
    }
  }
};

// Audit logging configuration
db.runCommand({
  auditConfig: {
    auditLog: {
      destination: "file",
      format: "JSON",
      path: "/var/log/mongodb/audit.json"
    },
    filter: {
      atype: { $in: ["authCheck", "authenticate", "createUser", "dropUser"] }
    }
  }
});

// =====================================================
// 7. TEMPORAL DATA MANAGEMENT
// =====================================================

// Time-series collection for product views/analytics
db.createCollection("productViews", {
  timeseries: {
    timeField: "timestamp",
    metaField: "productId",
    granularity: "minutes"
  }
});

// Sample time-series data
const timeSeriesData = {
  timestamp: new Date(),
  productId: ObjectId("product_123"),
  userId: ObjectId("user_456"),
  sessionId: "session_789",
  action: "view",
  metadata: {
    source: "search",
    category: "Electronics",
    userAgent: "Mozilla/5.0...",
    ipAddress: "192.168.1.1"
  }
};

// Temporal queries for trending products
const trendingProductsPipeline = [
  {
    $match: {
      timestamp: {
        $gte: new Date(new Date().setHours(new Date().getHours() - 24))
      },
      action: "view"
    }
  },
  {
    $group: {
      _id: "$productId",
      viewCount: { $sum: 1 },
      uniqueUsers: { $addToSet: "$userId" }
    }
  },
  {
    $addFields: {
      uniqueUserCount: { $size: "$uniqueUsers" }
    }
  },
  {
    $sort: { viewCount: -1 }
  },
  {
    $limit: 10
  },
  {
    $lookup: {
      from: "products",
      localField: "_id",
      foreignField: "_id",
      as: "product"
    }
  }
];

// =====================================================
// 8. GEOSPATIAL DATA & LOCATION-BASED FEATURES
// =====================================================

// Store locations collection
const storeSchema = {
  _id: ObjectId(),
  storeId: "STORE_SF_001",
  name: "Tech Store San Francisco",
  location: {
    type: "Point",
    coordinates: [-122.4194, 37.7749]
  },
  address: {
    street: "123 Market Street",
    city: "San Francisco",
    state: "CA",
    zipCode: "94105",
    country: "USA"
  },
  serviceArea: {
    type: "Polygon",
    coordinates: [[
      [-122.5, 37.7],
      [-122.3, 37.7],
      [-122.3, 37.8],
      [-122.5, 37.8],
      [-122.5, 37.7]
    ]]
  },
  inventory: [
    {
      productId: ObjectId("product_123"),
      quantity: 25,
      lastUpdated: new Date()
    }
  ]
};

// Geospatial indexes
db.stores.createIndex({ location: "2dsphere" });
db.stores.createIndex({ serviceArea: "2dsphere" });

// Find stores within delivery range
const nearbyStoresQuery = {
  location: {
    $near: {
      $geometry: {
        type: "Point",
        coordinates: [-122.4194, 37.7749]
      },
      $maxDistance: 10000 // 10km
    }
  }
};

// =====================================================
// 9. SAMPLE QUERIES & OPERATIONS
// =====================================================

// Insert sample products
db.products.insertMany([
  {
    sku: "LAPTOP-PRO-001",
    name: "MacBook Pro 16-inch",
    category: {
      primary: "Electronics",
      secondary: "Computers",
      tertiary: "Laptops"
    },
    pricing: {
      current: { price: 2499.00, currency: "USD" }
    },
    inventory: { available: 125 },
    reviews: {
      summary: { totalReviews: 1247, averageRating: 4.6 }
    },
    status: "active",
    timestamps: { createdAt: new Date() }
  },
  {
    sku: "PHONE-PRO-001",
    name: "iPhone 15 Pro",
    category: {
      primary: "Electronics",
      secondary: "Mobile",
      tertiary: "Smartphones"
    },
    pricing: {
      current: { price: 999.00, currency: "USD" }
    },
    inventory: { available: 200 },
    reviews: {
      summary: { totalReviews: 856, averageRating: 4.8 }
    },
    status: "active",
    timestamps: { createdAt: new Date() }
  }
]);

// Execute search pipeline
const searchResults = db.products.aggregate(searchAndFilterPipeline);

// Execute analytics pipeline
const analyticsResults = db.products.aggregate(analyticsPipeline);

// =====================================================
// 10. PERFORMANCE MONITORING & OPTIMIZATION
// =====================================================

// Enable profiling for slow operations
db.setProfilingLevel(2, { slowms: 100 });

// Index usage statistics
db.products.aggregate([
  { $indexStats: {} }
]);

// Collection statistics
db.products.stats();

// Explain query execution
db.products.find({ "category.primary": "Electronics" }).explain("executionStats");

// =====================================================
// SUMMARY OF ADVANCED NOSQL CONCEPTS IMPLEMENTED:
// =====================================================
/*
1. ✅ Schema Design: Document-based with embedded reviews, denormalized for performance
2. ✅ Sharding & Partitioning: Compound shard keys, hashed sharding, temporal partitioning
3. ✅ Indexing: Text, geospatial, compound, sparse, partial, TTL indexes
4. ✅ Aggregation: Complex pipelines for search, faceting, analytics, geospatial queries
5. ✅ CAP Theorem: Read preferences and write concerns for consistency/availability balance
6. ✅ Security: RBAC, field-level encryption, audit logging, user management
7. ✅ Temporal Data: Time-series collections, trending analysis, temporal queries
8. ✅ Geospatial: 2dsphere indexes, location-based search, service area queries
*/