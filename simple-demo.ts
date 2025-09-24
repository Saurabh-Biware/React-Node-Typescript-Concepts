/**
 * Simple Repository Demo - Working Example
 * This demonstrates the generic repository without complex imports
 */

// Base interface that all entities must implement
interface BaseEntity {
  id: string | number;
}

// Generic Repository class
class Repository<T extends BaseEntity> {
  private entities = new Map<string | number, T>();

  create(entity: T): T {
    if (this.entities.has(entity.id)) {
      throw new Error(`Entity with id ${entity.id} already exists`);
    }
    this.entities.set(entity.id, entity);
    return entity;
  }

  findById(id: string | number): T | undefined {
    return this.entities.get(id);
  }

  findAll(): T[] {
    return Array.from(this.entities.values());
  }

  findWhere(predicate: (entity: T) => boolean): T[] {
    return this.findAll().filter(predicate);
  }

  // Partial<T> makes all properties optional - perfect for updates
  update(id: string | number, updates: Partial<T>): T | undefined {
    const entity = this.entities.get(id);
    if (!entity) return undefined;
    
    const updatedEntity = { ...entity, ...updates };
    this.entities.set(id, updatedEntity);
    return updatedEntity;
  }

  delete(id: string | number): boolean {
    return this.entities.delete(id);
  }

  count(): number {
    return this.entities.size;
  }
}

// Example entity types
interface User extends BaseEntity {
  id: number;
  name: string;
  email: string;
  age: number;
  isActive: boolean;
}

interface Product extends BaseEntity {
  id: string;
  name: string;
  price: number;
  category: string;
}

// Demo function
function runDemo() {
  console.log("=== GENERIC REPOSITORY DEMO ===\n");

  // Create repositories for different types
  const userRepo = new Repository<User>();
  const productRepo = new Repository<Product>();

  // CREATE - Add entities
  const user1: User = {
    id: 1,
    name: "Alice",
    email: "alice@example.com", 
    age: 25,
    isActive: true
  };

  const product1: Product = {
    id: "prod-001",
    name: "Laptop",
    price: 999.99,
    category: "Electronics"
  };

  userRepo.create(user1);
  productRepo.create(product1);
  console.log("✅ Created user and product");

  // READ - Find entities
  const foundUser = userRepo.findById(1);
  console.log("📖 Found user:", foundUser?.name);

  const allProducts = productRepo.findAll();
  console.log("📖 All products:", allProducts.length);

  // UPDATE - Partial updates (key concept!)
  // Only update specific fields - others remain unchanged
  const updatedUser = userRepo.update(1, { 
    age: 26,           // Update age
    isActive: false    // Update status
    // name and email remain unchanged!
  });
  console.log("✏️  Updated user age:", updatedUser?.age);

  // QUERY - Find with conditions
  const activeUsers = userRepo.findWhere(user => user.isActive);
  console.log("🔍 Active users:", activeUsers.length);

  // DELETE
  const deleted = userRepo.delete(1);
  console.log("🗑️  User deleted:", deleted);

  console.log("\n=== UTILITY TYPES EXPLAINED ===");
  
  // Partial<T> - Makes all properties optional
  const partialUpdate: Partial<User> = {
    age: 30  // Only age, other fields optional
  };
  console.log("Partial<User> allows optional updates");

  // Pick<T, K> - Select only specific properties  
  const userSummary: Pick<User, 'id' | 'name'> = {
    id: 2,
    name: "Bob"
    // Only id and name required, others excluded
  };
  console.log("Pick<User, 'id' | 'name'> selects specific fields");

  // Omit<T, K> - Exclude specific properties
  const newUserData: Omit<User, 'id'> = {
    name: "Charlie",
    email: "charlie@example.com",
    age: 30,
    isActive: true
    // id is excluded - perfect for creation
  };
  console.log("Omit<User, 'id'> excludes id field");

  console.log("\n=== FINAL STATS ===");
  console.log(`Users: ${userRepo.count()}`);
  console.log(`Products: ${productRepo.count()}`);
}

// Run the demo
runDemo();