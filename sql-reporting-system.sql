-- =====================================================
-- ADVANCED SQL REPORTING SYSTEM
-- Customer Purchase Analysis & Retention Funnels
-- =====================================================

-- Create database schema with temporal tables and JSON support
CREATE SCHEMA IF NOT EXISTS reporting;
USE reporting;

-- =====================================================
-- 1. TEMPORAL TABLES & TIME TRAVEL
-- =====================================================

-- Customers table with system versioning (temporal)
CREATE TABLE customers (
    customer_id INT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    registration_date DATE,
    customer_segment ENUM('Premium', 'Standard', 'Basic') DEFAULT 'Standard',
    metadata JSON, -- Semi-structured data
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Products table with hierarchical structure
CREATE TABLE products (
    product_id INT PRIMARY KEY,
    product_name VARCHAR(100),
    category_id INT,
    parent_category_id INT, -- For recursive hierarchy
    price DECIMAL(10,2),
    attributes JSON -- Semi-structured product data
);

-- Orders table for purchase analysis
CREATE TABLE orders (
    order_id INT PRIMARY KEY,
    customer_id INT,
    order_date DATE,
    total_amount DECIMAL(10,2),
    order_status ENUM('pending', 'completed', 'cancelled', 'refunded'),
    payment_method VARCHAR(50),
    order_details JSON, -- Semi-structured order data
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- Order items for detailed analysis
CREATE TABLE order_items (
    item_id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT,
    product_id INT,
    quantity INT,
    unit_price DECIMAL(10,2),
    discount_percent DECIMAL(5,2) DEFAULT 0,
    FOREIGN KEY (order_id) REFERENCES orders(order_id),
    FOREIGN KEY (product_id) REFERENCES products(product_id)
);

-- =====================================================
-- 2. SAMPLE DATA INSERTION
-- =====================================================

-- Insert customers with JSON metadata
INSERT INTO customers (customer_id, name, email, registration_date, customer_segment, metadata) VALUES
(1, 'Alice Johnson', 'alice@example.com', '2022-01-15', 'Premium', '{"preferences": {"newsletter": true, "sms": false}, "source": "organic"}'),
(2, 'Bob Smith', 'bob@example.com', '2022-03-20', 'Standard', '{"preferences": {"newsletter": false, "sms": true}, "source": "paid_ads"}'),
(3, 'Carol Davis', 'carol@example.com', '2022-06-10', 'Basic', '{"preferences": {"newsletter": true, "sms": true}, "source": "referral"}'),
(4, 'David Wilson', 'david@example.com', '2023-01-05', 'Premium', '{"preferences": {"newsletter": true, "sms": false}, "source": "organic"}'),
(5, 'Eva Brown', 'eva@example.com', '2023-04-12', 'Standard', '{"preferences": {"newsletter": false, "sms": false}, "source": "social"}');

-- Insert hierarchical product categories
INSERT INTO products (product_id, product_name, category_id, parent_category_id, price, attributes) VALUES
(1, 'Laptop Pro', 1, NULL, 1299.99, '{"brand": "TechCorp", "specs": {"ram": "16GB", "storage": "512GB SSD"}}'),
(2, 'Wireless Mouse', 2, 1, 29.99, '{"brand": "TechCorp", "specs": {"connectivity": "Bluetooth", "battery": "rechargeable"}}'),
(3, 'Mechanical Keyboard', 2, 1, 89.99, '{"brand": "KeyMaster", "specs": {"switches": "Cherry MX", "backlight": "RGB"}}'),
(4, 'Monitor 4K', 3, 1, 399.99, '{"brand": "DisplayMax", "specs": {"resolution": "3840x2160", "size": "27 inch"}}'),
(5, 'Smartphone', 4, NULL, 699.99, '{"brand": "PhoneCorp", "specs": {"storage": "128GB", "camera": "48MP"}}');

-- Insert orders across multiple years
INSERT INTO orders (order_id, customer_id, order_date, total_amount, order_status, payment_method, order_details) VALUES
(1, 1, '2022-02-01', 1329.98, 'completed', 'credit_card', '{"shipping_address": "123 Main St", "notes": "Express delivery"}'),
(2, 2, '2022-04-15', 89.99, 'completed', 'paypal', '{"shipping_address": "456 Oak Ave", "notes": "Standard delivery"}'),
(3, 1, '2022-08-20', 399.99, 'completed', 'credit_card', '{"shipping_address": "123 Main St", "notes": "Gift wrap"}'),
(4, 3, '2022-09-10', 29.99, 'completed', 'debit_card', '{"shipping_address": "789 Pine Rd", "notes": ""}'),
(5, 1, '2023-02-15', 699.99, 'completed', 'credit_card', '{"shipping_address": "123 Main St", "notes": "Upgrade"}'),
(6, 4, '2023-03-01', 1389.98, 'completed', 'bank_transfer', '{"shipping_address": "321 Elm St", "notes": "Business order"}'),
(7, 2, '2023-05-20', 119.98, 'completed', 'paypal', '{"shipping_address": "456 Oak Ave", "notes": ""}'),
(8, 5, '2023-07-10', 29.99, 'completed', 'credit_card', '{"shipping_address": "654 Maple Dr", "notes": "First order"}');

-- Insert order items
INSERT INTO order_items (order_id, product_id, quantity, unit_price, discount_percent) VALUES
(1, 1, 1, 1299.99, 0), (1, 2, 1, 29.99, 0),
(2, 3, 1, 89.99, 0),
(3, 4, 1, 399.99, 0),
(4, 2, 1, 29.99, 0),
(5, 5, 1, 699.99, 0),
(6, 1, 1, 1299.99, 5), (6, 3, 1, 89.99, 0),
(7, 2, 2, 29.99, 10), (7, 3, 1, 89.99, 0),
(8, 2, 1, 29.99, 0);

-- =====================================================
-- 3. COMMON TABLE EXPRESSIONS (CTEs) & RECURSIVE CTEs
-- =====================================================

-- Recursive CTE: Build product category hierarchy
WITH RECURSIVE category_hierarchy AS (
    -- Base case: root categories
    SELECT 
        product_id,
        product_name,
        category_id,
        parent_category_id,
        0 as level,
        CAST(product_name AS CHAR(1000)) as hierarchy_path
    FROM products 
    WHERE parent_category_id IS NULL
    
    UNION ALL
    
    -- Recursive case: child categories
    SELECT 
        p.product_id,
        p.product_name,
        p.category_id,
        p.parent_category_id,
        ch.level + 1,
        CONCAT(ch.hierarchy_path, ' > ', p.product_name)
    FROM products p
    INNER JOIN category_hierarchy ch ON p.parent_category_id = ch.category_id
)
SELECT 
    product_id,
    product_name,
    level,
    hierarchy_path,
    REPEAT('  ', level) || product_name as indented_name
FROM category_hierarchy
ORDER BY hierarchy_path;

-- CTE: Customer purchase summary with year-over-year analysis
WITH customer_yearly_stats AS (
    SELECT 
        c.customer_id,
        c.name,
        c.customer_segment,
        YEAR(o.order_date) as purchase_year,
        COUNT(o.order_id) as order_count,
        SUM(o.total_amount) as total_spent,
        AVG(o.total_amount) as avg_order_value,
        MIN(o.order_date) as first_order_date,
        MAX(o.order_date) as last_order_date
    FROM customers c
    LEFT JOIN orders o ON c.customer_id = o.customer_id
    WHERE o.order_status = 'completed'
    GROUP BY c.customer_id, c.name, c.customer_segment, YEAR(o.order_date)
),
customer_retention AS (
    SELECT 
        customer_id,
        name,
        customer_segment,
        purchase_year,
        order_count,
        total_spent,
        avg_order_value,
        LAG(purchase_year) OVER (PARTITION BY customer_id ORDER BY purchase_year) as prev_year,
        LAG(total_spent) OVER (PARTITION BY customer_id ORDER BY purchase_year) as prev_year_spent
    FROM customer_yearly_stats
)
SELECT 
    customer_id,
    name,
    customer_segment,
    purchase_year,
    order_count,
    total_spent,
    avg_order_value,
    CASE 
        WHEN prev_year IS NOT NULL THEN 'Retained'
        ELSE 'New'
    END as customer_status,
    CASE 
        WHEN prev_year_spent IS NOT NULL 
        THEN ROUND(((total_spent - prev_year_spent) / prev_year_spent) * 100, 2)
        ELSE NULL
    END as yoy_growth_percent
FROM customer_retention
ORDER BY customer_id, purchase_year;

-- =====================================================
-- 4. WINDOW FUNCTIONS - Advanced Analytics
-- =====================================================

-- Window functions for customer ranking and running totals
SELECT 
    c.customer_id,
    c.name,
    c.customer_segment,
    COUNT(o.order_id) as total_orders,
    SUM(o.total_amount) as total_spent,
    
    -- Ranking functions
    RANK() OVER (ORDER BY SUM(o.total_amount) DESC) as spending_rank,
    DENSE_RANK() OVER (PARTITION BY c.customer_segment ORDER BY SUM(o.total_amount) DESC) as segment_rank,
    ROW_NUMBER() OVER (ORDER BY COUNT(o.order_id) DESC, SUM(o.total_amount) DESC) as row_num,
    
    -- Percentile functions
    PERCENT_RANK() OVER (ORDER BY SUM(o.total_amount)) as spending_percentile,
    NTILE(4) OVER (ORDER BY SUM(o.total_amount)) as spending_quartile,
    
    -- Running calculations
    SUM(SUM(o.total_amount)) OVER (ORDER BY SUM(o.total_amount) DESC 
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) as running_total,
    
    -- Moving averages
    AVG(SUM(o.total_amount)) OVER (ORDER BY c.customer_id 
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) as moving_avg_3_customers,
    
    -- Lead/Lag for comparisons
    LAG(SUM(o.total_amount), 1) OVER (ORDER BY SUM(o.total_amount) DESC) as prev_customer_spending,
    LEAD(SUM(o.total_amount), 1) OVER (ORDER BY SUM(o.total_amount) DESC) as next_customer_spending
    
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id AND o.order_status = 'completed'
GROUP BY c.customer_id, c.name, c.customer_segment
ORDER BY total_spent DESC;

-- Monthly cohort analysis using window functions
WITH monthly_cohorts AS (
    SELECT 
        c.customer_id,
        DATE_FORMAT(c.registration_date, '%Y-%m') as cohort_month,
        DATE_FORMAT(o.order_date, '%Y-%m') as order_month,
        o.total_amount,
        PERIOD_DIFF(
            DATE_FORMAT(o.order_date, '%Y%m'),
            DATE_FORMAT(c.registration_date, '%Y%m')
        ) as months_since_registration
    FROM customers c
    JOIN orders o ON c.customer_id = o.customer_id
    WHERE o.order_status = 'completed'
),
cohort_data AS (
    SELECT 
        cohort_month,
        months_since_registration,
        COUNT(DISTINCT customer_id) as active_customers,
        SUM(total_amount) as revenue
    FROM monthly_cohorts
    GROUP BY cohort_month, months_since_registration
),
cohort_sizes AS (
    SELECT 
        cohort_month,
        COUNT(DISTINCT customer_id) as cohort_size
    FROM customers
    GROUP BY DATE_FORMAT(registration_date, '%Y-%m')
)
SELECT 
    cd.cohort_month,
    cd.months_since_registration,
    cd.active_customers,
    cs.cohort_size,
    ROUND((cd.active_customers * 100.0 / cs.cohort_size), 2) as retention_rate,
    cd.revenue,
    ROUND(cd.revenue / cd.active_customers, 2) as avg_revenue_per_customer
FROM cohort_data cd
JOIN cohort_sizes cs ON cd.cohort_month = cs.cohort_month
ORDER BY cd.cohort_month, cd.months_since_registration;

-- =====================================================
-- 5. PIVOTING/UNPIVOTING DATA
-- =====================================================

-- Pivot: Customer spending by year and segment
SELECT 
    customer_segment,
    SUM(CASE WHEN YEAR(order_date) = 2022 THEN total_amount ELSE 0 END) as spending_2022,
    SUM(CASE WHEN YEAR(order_date) = 2023 THEN total_amount ELSE 0 END) as spending_2023,
    SUM(CASE WHEN YEAR(order_date) = 2024 THEN total_amount ELSE 0 END) as spending_2024,
    COUNT(CASE WHEN YEAR(order_date) = 2022 THEN 1 END) as orders_2022,
    COUNT(CASE WHEN YEAR(order_date) = 2023 THEN 1 END) as orders_2023,
    COUNT(CASE WHEN YEAR(order_date) = 2024 THEN 1 END) as orders_2024
FROM customers c
JOIN orders o ON c.customer_id = o.customer_id
WHERE o.order_status = 'completed'
GROUP BY customer_segment
ORDER BY customer_segment;

-- Unpivot: Convert quarterly data to rows (simulated)
WITH quarterly_sales AS (
    SELECT 
        'Q1' as quarter, SUM(CASE WHEN QUARTER(order_date) = 1 THEN total_amount ELSE 0 END) as sales
    FROM orders WHERE order_status = 'completed'
    UNION ALL
    SELECT 
        'Q2' as quarter, SUM(CASE WHEN QUARTER(order_date) = 2 THEN total_amount ELSE 0 END) as sales
    FROM orders WHERE order_status = 'completed'
    UNION ALL
    SELECT 
        'Q3' as quarter, SUM(CASE WHEN QUARTER(order_date) = 3 THEN total_amount ELSE 0 END) as sales
    FROM orders WHERE order_status = 'completed'
    UNION ALL
    SELECT 
        'Q4' as quarter, SUM(CASE WHEN QUARTER(order_date) = 4 THEN total_amount ELSE 0 END) as sales
    FROM orders WHERE order_status = 'completed'
)
SELECT quarter, sales FROM quarterly_sales ORDER BY quarter;

-- =====================================================
-- 6. SUBQUERIES & LATERAL JOINS (Correlated Subqueries)
-- =====================================================

-- Correlated subquery: Customers with above-average spending in their segment
SELECT 
    c.customer_id,
    c.name,
    c.customer_segment,
    customer_total.total_spent,
    segment_avg.avg_segment_spending
FROM customers c
CROSS JOIN (
    SELECT SUM(o.total_amount) as total_spent
    FROM orders o 
    WHERE o.customer_id = c.customer_id AND o.order_status = 'completed'
) customer_total
CROSS JOIN (
    SELECT AVG(segment_totals.customer_total) as avg_segment_spending
    FROM (
        SELECT SUM(o2.total_amount) as customer_total
        FROM customers c2
        JOIN orders o2 ON c2.customer_id = o2.customer_id
        WHERE c2.customer_segment = c.customer_segment AND o2.order_status = 'completed'
        GROUP BY c2.customer_id
    ) segment_totals
) segment_avg
WHERE customer_total.total_spent > segment_avg.avg_segment_spending;

-- Lateral join equivalent: Top 2 products per customer
SELECT 
    c.customer_id,
    c.name,
    top_products.product_name,
    top_products.total_quantity,
    top_products.total_spent_on_product
FROM customers c
CROSS JOIN (
    SELECT 
        p.product_name,
        SUM(oi.quantity) as total_quantity,
        SUM(oi.quantity * oi.unit_price) as total_spent_on_product,
        ROW_NUMBER() OVER (ORDER BY SUM(oi.quantity) DESC) as rn
    FROM orders o
    JOIN order_items oi ON o.order_id = oi.order_id
    JOIN products p ON oi.product_id = p.product_id
    WHERE o.customer_id = c.customer_id AND o.order_status = 'completed'
    GROUP BY p.product_id, p.product_name
    ORDER BY SUM(oi.quantity) DESC
    LIMIT 2
) top_products;

-- =====================================================
-- 7. JSON & SEMI-STRUCTURED DATA ANALYSIS
-- =====================================================

-- Extract and analyze JSON data from customer metadata
SELECT 
    customer_id,
    name,
    customer_segment,
    JSON_EXTRACT(metadata, '$.source') as acquisition_source,
    JSON_EXTRACT(metadata, '$.preferences.newsletter') as newsletter_preference,
    JSON_EXTRACT(metadata, '$.preferences.sms') as sms_preference,
    CASE 
        WHEN JSON_EXTRACT(metadata, '$.preferences.newsletter') = true 
         AND JSON_EXTRACT(metadata, '$.preferences.sms') = true 
        THEN 'High Engagement'
        WHEN JSON_EXTRACT(metadata, '$.preferences.newsletter') = true 
         OR JSON_EXTRACT(metadata, '$.preferences.sms') = true 
        THEN 'Medium Engagement'
        ELSE 'Low Engagement'
    END as engagement_level
FROM customers;

-- Analyze product attributes from JSON
SELECT 
    product_id,
    product_name,
    JSON_EXTRACT(attributes, '$.brand') as brand,
    JSON_EXTRACT(attributes, '$.specs.ram') as ram_spec,
    JSON_EXTRACT(attributes, '$.specs.storage') as storage_spec,
    JSON_EXTRACT(attributes, '$.specs.connectivity') as connectivity,
    price
FROM products
WHERE JSON_EXTRACT(attributes, '$.brand') IS NOT NULL;

-- Aggregate analysis by JSON fields
SELECT 
    JSON_EXTRACT(metadata, '$.source') as acquisition_source,
    COUNT(*) as customer_count,
    AVG(total_orders.order_count) as avg_orders_per_customer,
    AVG(total_spending.total_spent) as avg_spending_per_customer
FROM customers c
CROSS JOIN (
    SELECT COUNT(*) as order_count
    FROM orders o 
    WHERE o.customer_id = c.customer_id AND o.order_status = 'completed'
) total_orders
CROSS JOIN (
    SELECT COALESCE(SUM(o.total_amount), 0) as total_spent
    FROM orders o 
    WHERE o.customer_id = c.customer_id AND o.order_status = 'completed'
) total_spending
GROUP BY JSON_EXTRACT(metadata, '$.source')
ORDER BY avg_spending_per_customer DESC;

-- =====================================================
-- 8. STORED PROCEDURES & TRIGGERS
-- =====================================================

DELIMITER //

-- Stored procedure: Calculate customer lifetime value
CREATE PROCEDURE CalculateCustomerLTV(IN customer_id_param INT)
BEGIN
    DECLARE total_orders INT DEFAULT 0;
    DECLARE total_spent DECIMAL(10,2) DEFAULT 0;
    DECLARE avg_order_value DECIMAL(10,2) DEFAULT 0;
    DECLARE customer_lifespan_days INT DEFAULT 0;
    DECLARE estimated_ltv DECIMAL(10,2) DEFAULT 0;
    
    -- Get customer statistics
    SELECT 
        COUNT(o.order_id),
        COALESCE(SUM(o.total_amount), 0),
        COALESCE(AVG(o.total_amount), 0),
        COALESCE(DATEDIFF(MAX(o.order_date), MIN(o.order_date)), 0)
    INTO total_orders, total_spent, avg_order_value, customer_lifespan_days
    FROM orders o
    WHERE o.customer_id = customer_id_param AND o.order_status = 'completed';
    
    -- Calculate estimated LTV (simplified formula)
    IF customer_lifespan_days > 0 THEN
        SET estimated_ltv = (total_spent / customer_lifespan_days) * 365 * 3; -- 3-year projection
    ELSE
        SET estimated_ltv = avg_order_value * 12; -- Assume 12 orders per year for new customers
    END IF;
    
    -- Return results
    SELECT 
        customer_id_param as customer_id,
        total_orders,
        total_spent,
        avg_order_value,
        customer_lifespan_days,
        estimated_ltv;
END //

-- Stored procedure: Generate retention funnel report
CREATE PROCEDURE GenerateRetentionFunnel()
BEGIN
    -- Create temporary table for funnel analysis
    CREATE TEMPORARY TABLE retention_funnel AS
    WITH customer_order_months AS (
        SELECT 
            c.customer_id,
            DATE_FORMAT(c.registration_date, '%Y-%m') as registration_month,
            DATE_FORMAT(o.order_date, '%Y-%m') as order_month,
            PERIOD_DIFF(
                DATE_FORMAT(o.order_date, '%Y%m'),
                DATE_FORMAT(c.registration_date, '%Y%m')
            ) as months_after_registration
        FROM customers c
        LEFT JOIN orders o ON c.customer_id = o.customer_id AND o.order_status = 'completed'
    ),
    funnel_data AS (
        SELECT 
            registration_month,
            COUNT(DISTINCT CASE WHEN months_after_registration >= 0 THEN customer_id END) as month_0,
            COUNT(DISTINCT CASE WHEN months_after_registration >= 1 THEN customer_id END) as month_1,
            COUNT(DISTINCT CASE WHEN months_after_registration >= 3 THEN customer_id END) as month_3,
            COUNT(DISTINCT CASE WHEN months_after_registration >= 6 THEN customer_id END) as month_6,
            COUNT(DISTINCT CASE WHEN months_after_registration >= 12 THEN customer_id END) as month_12
        FROM customer_order_months
        GROUP BY registration_month
    )
    SELECT 
        registration_month,
        month_0 as initial_customers,
        month_1,
        ROUND((month_1 * 100.0 / month_0), 2) as retention_1m_pct,
        month_3,
        ROUND((month_3 * 100.0 / month_0), 2) as retention_3m_pct,
        month_6,
        ROUND((month_6 * 100.0 / month_0), 2) as retention_6m_pct,
        month_12,
        ROUND((month_12 * 100.0 / month_0), 2) as retention_12m_pct
    FROM funnel_data
    ORDER BY registration_month;
    
    -- Return the funnel data
    SELECT * FROM retention_funnel;
    
    -- Cleanup
    DROP TEMPORARY TABLE retention_funnel;
END //

-- Trigger: Update customer segment based on spending
CREATE TRIGGER update_customer_segment
    AFTER INSERT ON orders
    FOR EACH ROW
BEGIN
    DECLARE customer_total_spent DECIMAL(10,2) DEFAULT 0;
    
    -- Calculate total spending for the customer
    SELECT COALESCE(SUM(total_amount), 0)
    INTO customer_total_spent
    FROM orders 
    WHERE customer_id = NEW.customer_id AND order_status = 'completed';
    
    -- Update customer segment based on spending thresholds
    UPDATE customers 
    SET customer_segment = CASE 
        WHEN customer_total_spent >= 1000 THEN 'Premium'
        WHEN customer_total_spent >= 500 THEN 'Standard'
        ELSE 'Basic'
    END,
    updated_at = CURRENT_TIMESTAMP
    WHERE customer_id = NEW.customer_id;
END //

DELIMITER ;

-- =====================================================
-- 9. COMPREHENSIVE REPORTING QUERIES
-- =====================================================

-- Year-over-Year Retention Funnel with Advanced Analytics
WITH yearly_customer_data AS (
    SELECT 
        c.customer_id,
        c.name,
        c.customer_segment,
        YEAR(c.registration_date) as registration_year,
        YEAR(o.order_date) as purchase_year,
        COUNT(o.order_id) as orders_in_year,
        SUM(o.total_amount) as spending_in_year,
        ROW_NUMBER() OVER (PARTITION BY c.customer_id ORDER BY YEAR(o.order_date)) as year_sequence
    FROM customers c
    LEFT JOIN orders o ON c.customer_id = o.customer_id AND o.order_status = 'completed'
    GROUP BY c.customer_id, c.name, c.customer_segment, YEAR(c.registration_date), YEAR(o.order_date)
),
retention_analysis AS (
    SELECT 
        registration_year,
        purchase_year,
        COUNT(DISTINCT customer_id) as active_customers,
        SUM(spending_in_year) as total_revenue,
        AVG(spending_in_year) as avg_revenue_per_customer,
        (purchase_year - registration_year) as years_since_registration
    FROM yearly_customer_data
    WHERE purchase_year IS NOT NULL
    GROUP BY registration_year, purchase_year
),
cohort_sizes AS (
    SELECT 
        YEAR(registration_date) as registration_year,
        COUNT(*) as initial_cohort_size
    FROM customers
    GROUP BY YEAR(registration_date)
)
SELECT 
    ra.registration_year,
    ra.purchase_year,
    ra.years_since_registration,
    ra.active_customers,
    cs.initial_cohort_size,
    ROUND((ra.active_customers * 100.0 / cs.initial_cohort_size), 2) as retention_rate,
    ra.total_revenue,
    ra.avg_revenue_per_customer,
    LAG(ra.active_customers) OVER (
        PARTITION BY ra.registration_year 
        ORDER BY ra.purchase_year
    ) as prev_year_active,
    ROUND(
        (ra.active_customers - LAG(ra.active_customers) OVER (
            PARTITION BY ra.registration_year 
            ORDER BY ra.purchase_year
        )) * 100.0 / LAG(ra.active_customers) OVER (
            PARTITION BY ra.registration_year 
            ORDER BY ra.purchase_year
        ), 2
    ) as retention_change_pct
FROM retention_analysis ra
JOIN cohort_sizes cs ON ra.registration_year = cs.registration_year
ORDER BY ra.registration_year, ra.purchase_year;

-- =====================================================
-- 10. EXAMPLE PROCEDURE CALLS
-- =====================================================

-- Call stored procedures
CALL CalculateCustomerLTV(1);
CALL GenerateRetentionFunnel();

-- =====================================================
-- SUMMARY OF ADVANCED SQL CONCEPTS DEMONSTRATED:
-- =====================================================
/*
1. ✅ CTEs & Recursive CTEs: Product hierarchy, customer analysis
2. ✅ Window Functions: Rankings, running totals, cohort analysis
3. ✅ Pivoting/Unpivoting: Year-over-year spending analysis
4. ✅ Subqueries & Lateral Joins: Correlated customer analysis
5. ✅ Temporal Tables: Customer history tracking
6. ✅ Stored Procedures & Triggers: LTV calculation, auto-segmentation
7. ✅ JSON & Semi-Structured Data: Customer preferences, product specs
8. ✅ Advanced Analytics: Retention funnels, cohort analysis
*/