export interface User {
  id: number;
  name: string;
  email: string;
  username: string;
  avatar?: string;
}

export interface Post {
  id: number;
  user_id: number;
  image_url: string;
  caption: string;
  likes_count: number;
  comments_count: number;
  is_liked: boolean;
  created_at: string;
  user: User;
}

export interface Comment {
  id: number;
  post_id: number;
  user_id: number;
  content: string;
  created_at: string;
  user: User;
}

export interface AuthResponse {
  user: User;
  token: string;
}
