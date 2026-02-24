-- TechMaze Database Setup Script
-- Run this entire script in your Supabase SQL Editor

-- ==========================================
-- STEP 1: Create User Profiles and Submissions
-- ==========================================

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create code_submissions table
CREATE TABLE IF NOT EXISTS code_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  language text NOT NULL,
  code text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE code_submissions ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Public profiles are viewable by everyone"
  ON profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Code submissions policies
CREATE POLICY "Users can view their own submissions"
  ON code_submissions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own submissions"
  ON code_submissions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own submissions"
  ON code_submissions FOR UPDATE
  USING (auth.uid() = user_id);

-- ==========================================
-- STEP 2: Create Admin System
-- ==========================================

-- Drop existing admin tables if they exist
DROP TABLE IF EXISTS admin_sessions CASCADE;
DROP TABLE IF EXISTS admin_credentials CASCADE;

-- Create admin_credentials table
CREATE TABLE admin_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create admin_sessions table
CREATE TABLE admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES admin_credentials(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL
);

-- Enable RLS for admin tables
ALTER TABLE admin_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;

-- Admin policies
CREATE POLICY "Public can read admin credentials"
  ON admin_credentials
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Public can manage admin sessions"
  ON admin_sessions
  FOR ALL
  TO public
  USING (true);

-- Insert default admin user (username: admin, password: admin123)
INSERT INTO admin_credentials (username, password_hash)
VALUES ('admin', '$2a$10$5DgRoq6Qh9ZHCqCpqvqF5OUvG.dYxlOnT7BVqTNxms0jw9QwXl7Uy')
ON CONFLICT (username) DO NOTHING;

-- ==========================================
-- STEP 3: Create Resource Management Tables
-- ==========================================

-- Drop existing resource tables if they exist
DROP TABLE IF EXISTS youtube_resources CASCADE;
DROP TABLE IF EXISTS notes_resources CASCADE;

-- Create youtube_resources table
CREATE TABLE youtube_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  language text NOT NULL CHECK (language = ANY (ARRAY['Python'::text, 'C'::text, 'C++'::text, 'Go'::text])),
  title text NOT NULL,
  url text NOT NULL CHECK (url ~ '^https?://'),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create notes_resources table
CREATE TABLE notes_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  language text NOT NULL CHECK (language = ANY (ARRAY['Python'::text, 'C'::text, 'C++'::text, 'Go'::text])),
  title text NOT NULL,
  url text NOT NULL CHECK (url ~ '^https?://'),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS for resource tables
ALTER TABLE youtube_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes_resources ENABLE ROW LEVEL SECURITY;

-- YouTube resources policies
CREATE POLICY "Anyone can view youtube resources"
  ON youtube_resources
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage youtube resources"
  ON youtube_resources
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Notes resources policies
CREATE POLICY "Anyone can view notes resources"
  ON notes_resources
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage notes resources"
  ON notes_resources
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ==========================================
-- STEP 4: Add Performance Indexes
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_youtube_resources_language ON youtube_resources(language);
CREATE INDEX IF NOT EXISTS idx_notes_resources_language ON notes_resources(language);
CREATE INDEX IF NOT EXISTS idx_youtube_resources_created_at ON youtube_resources(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_resources_created_at ON notes_resources(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_code_submissions_user_id ON code_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin_id ON admin_sessions(admin_id);

-- ==========================================
-- STEP 5: Create Users Table (if needed)
-- ==========================================

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users are viewable by everyone"
  ON users FOR SELECT
  USING (true);

-- ==========================================
-- Database Setup Complete!
-- ==========================================
