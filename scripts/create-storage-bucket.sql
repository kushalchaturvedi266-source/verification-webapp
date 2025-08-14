-- Create the storage bucket for Aadhaar images
INSERT INTO storage.buckets (id, name, public)
VALUES ('aadhaar-images', 'aadhaar-images', true);

-- Create policy to allow public uploads to the bucket
CREATE POLICY "Allow public uploads" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'aadhaar-images');

-- Create policy to allow public access to view images
CREATE POLICY "Allow public access" ON storage.objects
FOR SELECT USING (bucket_id = 'aadhaar-images');

-- Create policy to allow public updates (for upserts)
CREATE POLICY "Allow public updates" ON storage.objects
FOR UPDATE USING (bucket_id = 'aadhaar-images');
