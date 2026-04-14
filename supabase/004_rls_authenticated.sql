-- Add RLS policies for authenticated users (dashboard staff)
-- Run this in Supabase SQL Editor

-- server_calls: authenticated users can read and update
CREATE POLICY "auth_select_calls" ON server_calls FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_update_calls" ON server_calls FOR UPDATE TO authenticated USING (true);

-- orders: authenticated users can read and update
CREATE POLICY "auth_select_orders" ON orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_update_orders" ON orders FOR UPDATE TO authenticated USING (true);

-- order_items: authenticated users can read and update
CREATE POLICY "auth_select_items" ON order_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_update_items" ON order_items FOR UPDATE TO authenticated USING (true);

-- sessions: authenticated users can read
CREATE POLICY "auth_select_sessions" ON sessions FOR SELECT TO authenticated USING (true);

-- tables: authenticated users can read and update
CREATE POLICY "auth_update_tables" ON tables FOR UPDATE TO authenticated USING (true);

-- categories: authenticated users can do everything
CREATE POLICY "auth_all_categories" ON categories FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- dishes: authenticated users can do everything
CREATE POLICY "auth_all_dishes" ON dishes FOR ALL TO authenticated USING (true) WITH CHECK (true);
