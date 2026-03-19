import { Platform } from "react-native";
import api from "../api/axios";
import { useAuthStore } from "../store/useAuthStore";

export interface CreatePostPayload {
  caption: string;
  tags?: string; // comma-separated: "#expo,#laravel"
  imageUri?: string; // local file URI
  videoUri?: string; // local file URI
  thumbnailUri?: string; // local file URI (video thumbnail)
}

export interface CreatePostPayload {
  caption: string;
  tags?: string;
  imageUri?: string;
  videoUri?: string;
  thumbnailUri?: string;
}

export interface Comment {
  id: number;
  user_id: number;
  post_id: number;
  content: string;
  created_at: string;
  user: {
    id: number;
    name: string;
    username?: string;
    email: string;
  };
}

export interface Post {
  id: number;
  user_id: number;
  caption: string;
  media_type: "image" | "video" | "none";
  image_url: string | null;
  video_url: string | null;
  thumbnail_url: string | null;
  tags: string[] | null;
  likes_count: number;
  comments_count: number;
  is_liked_by_me?: boolean;
  created_at: string;
  user: {
    id: number;
    name: string;
    username?: string;
    email: string;
  };
}

const postService = {
  /**
   * Fetch paginated feed
   */
  async getFeed(
    page = 1,
    userId?: number,
    perPage = 5,
  ): Promise<{
    data: Post[];
    current_page: number;
    last_page: number;
    total: number;
  }> {
    let url = `/posts?page=${page}&per_page=${perPage}`;
    if (userId) url += `&user_id=${userId}`;
    const { token } = useAuthStore.getState();
    const config = token
      ? { headers: { Authorization: `Bearer ${token}` } }
      : {};
    const response = await api.get(url, config);
    return response.data;
  },

  /**
   * Create a new post (image or video)
   * Uses FormData so we can attach binary files.
   */
  async createPost(payload: CreatePostPayload): Promise<Post> {
    const { token } = useAuthStore.getState();

    const formData = new FormData();
    formData.append("caption", payload.caption);

    if (payload.tags) {
      formData.append("tags", payload.tags);
    }

    const appendMedia = async (
      fieldName: string,
      uri: string,
      mime: string,
      defaultName: string,
    ) => {
      const filename = uri.split("/").pop() || defaultName;
      if (Platform.OS === "web") {
        const response = await fetch(uri);
        const blob = await response.blob();
        formData.append(fieldName, blob, filename);
      } else {
        formData.append(fieldName, {
          uri,
          name: filename,
          type: mime,
        } as any);
      }
    };

    if (payload.imageUri) {
      const ext = payload.imageUri.split(".").pop()?.toLowerCase() || "jpg";
      const mimeMap: Record<string, string> = {
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        png: "image/png",
        gif: "image/gif",
        webp: "image/webp",
      };
      await appendMedia(
        "image",
        payload.imageUri,
        mimeMap[ext] ?? "image/jpeg",
        "image.jpg",
      );
    }

    if (payload.videoUri) {
      const ext = payload.videoUri.split(".").pop()?.toLowerCase() || "mp4";
      const mimeMap: Record<string, string> = {
        mp4: "video/mp4",
        mov: "video/quicktime",
        avi: "video/x-msvideo",
      };
      await appendMedia(
        "video",
        payload.videoUri,
        mimeMap[ext] ?? "video/mp4",
        "video.mp4",
      );
    }

    if (payload.thumbnailUri) {
      await appendMedia(
        "thumbnail",
        payload.thumbnailUri,
        "image/jpeg",
        "thumb.jpg",
      );
    }

    const response = await api.post("/posts", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data;
  },

  /**
   * Delete a post by ID
   */
  async deletePost(postId: number): Promise<void> {
    const { token } = useAuthStore.getState();
    await api.delete(`/posts/${postId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  /**
   * Toggle Like for a post
   */
  async toggleLike(
    postId: number,
  ): Promise<{ message: string; is_liked_by_me: boolean }> {
    const { token } = useAuthStore.getState();
    const response = await api.post(
      `/posts/${postId}/like`,
      {},
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    return response.data;
  },

  /**
   * Get Comments for a post
   */
  async getComments(postId: number): Promise<Comment[]> {
    const response = await api.get(`/posts/${postId}/comments`);
    return response.data;
  },

  /**
   * Add a Comment
   */
  async addComment(postId: number, content: string): Promise<Comment> {
    const { token } = useAuthStore.getState();
    const response = await api.post(
      `/posts/${postId}/comments`,
      { content },
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    return response.data;
  },
};

export default postService;
