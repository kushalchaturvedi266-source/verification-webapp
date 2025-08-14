-- Create table for storing Aadhaar verification data
CREATE TABLE IF NOT EXISTS aadhaar_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  aadhaar_number VARCHAR(12) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  image_url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_aadhaar_number ON aadhaar_users(aadhaar_number);
