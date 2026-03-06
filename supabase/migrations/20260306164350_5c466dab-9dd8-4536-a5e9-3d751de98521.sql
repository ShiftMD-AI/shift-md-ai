
-- Allow authenticated users to read all profiles (for staff roster display)
CREATE POLICY "Authenticated users can read all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (true);
