-- Enable RLS on the aadhaar_users table (if not already enabled)
ALTER TABLE aadhaar_users ENABLE ROW LEVEL SECURITY;

-- Create policy to allow anyone to insert new records
CREATE POLICY "Allow public insert on aadhaar_users" 
ON aadhaar_users 
FOR INSERT 
TO public 
WITH CHECK (true);

-- Create policy to allow anyone to select records
CREATE POLICY "Allow public select on aadhaar_users" 
ON aadhaar_users 
FOR SELECT 
TO public 
USING (true);

-- Create policy to allow anyone to update records (needed for verification updates)
CREATE POLICY "Allow public update on aadhaar_users" 
ON aadhaar_users 
FOR UPDATE 
TO public 
USING (true) 
WITH CHECK (true);
