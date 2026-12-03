CREATE TABLE IF NOT EXISTS users (
  id UUID NOT NULL,
  username TEXT NOT NULL,
  email VARCHAR(255),
  password TEXT,
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_username_unique UNIQUE (username),
  CONSTRAINT users_email_key UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS files (
  id UUID NOT NULL,
  user_id UUID NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT,
  size BIGINT,
  path TEXT NOT NULL,
  CONSTRAINT files_pkey PRIMARY KEY (id),
  CONSTRAINT files_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id)
);
