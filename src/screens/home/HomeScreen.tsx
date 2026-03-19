import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Platform,
  ActivityIndicator,
  RefreshControl,
  DeviceEventEmitter,
} from "react-native";
import { Image } from "expo-image";
import Toast from "react-native-toast-message";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  LogOut,
  Instagram,
  Send,
  Heart,
  MessageCircle,
  Bookmark,
  PlayCircle,
} from "lucide-react-native";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer, VideoView } from "expo-video";
import { Colors } from "../../constants/Colors";
import { useAuthStore } from "../../store/useAuthStore";
import postService, { Post } from "../../services/post.service";

const FeedVideo = ({ url, style, onPress }: any) => {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.pause(); // Just load first frame as poster
  });
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress}>
      <View>
        <VideoView player={player} style={style} contentFit="cover" />
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "rgba(0,0,0,0.2)",
          }}
        >
          <PlayCircle color="white" size={48} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const HomeScreen = ({ navigation }: any) => {
  const { logout, user, isAuthenticated } = useAuthStore();

  const [posts, setPosts] = useState<Post[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // ── Fetch a specific page of posts ──────────────────────────────────────────
  const fetchPosts = useCallback(async (pageNum: number, replace: boolean) => {
    try {
      const data = await postService.getFeed(pageNum);
      setLastPage(data.last_page);
      if (replace) {
        setPosts(data.data);
      } else {
        setPosts((prev) => [...prev, ...data.data]);
      }
      setPage(pageNum);
    } catch (e) {
      console.error("Failed to load posts:", e);
    }
  }, []);

  // ── Initial load & Event Listeners ──────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setLoadingInit(true);
      await fetchPosts(1, true);
      setLoadingInit(false);
    })();

    const subscription = DeviceEventEmitter.addListener(
      "post_updated",
      (updates) => {
        setPosts((prevPosts) => {
          if (updates.deleted) {
            return prevPosts.filter((p) => p.id !== updates.postId);
          }
          return prevPosts.map((p) => {
            if (p.id === updates.postId) {
              return {
                ...p,
                ...updates,
              };
            }
            return p;
          });
        });
      },
    );

    return () => {
      subscription.remove();
    };
  }, [fetchPosts]);

  // ── Pull-to-refresh ───────────────────────────────────────────────────────────
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchPosts(1, true);
    setRefreshing(false);
  };

  // ── Infinite scroll: load next page ─────────────────────────────────────────
  const handleEndReached = async () => {
    if (loadingMore || page >= lastPage) return;
    setLoadingMore(true);
    await fetchPosts(page + 1, false);
    setLoadingMore(false);
  };

  const handleLike = async (post: Post) => {
    if (!user) {
      Toast.show({
        type: "error",
        text1: "Oops!",
        text2: "Silakan login dulu.",
      });
      return;
    }
    const wasLiked = post.is_liked_by_me;
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id === post.id) {
          return {
            ...p,
            is_liked_by_me: !wasLiked,
            likes_count: wasLiked ? p.likes_count - 1 : p.likes_count + 1,
          };
        }
        return p;
      }),
    );

    try {
      const res = await postService.toggleLike(post.id);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, is_liked_by_me: res.is_liked_by_me } : p,
        ),
      );
    } catch (e) {
      console.error(e);
      // Revert optimism
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? {
                ...p,
                is_liked_by_me: wasLiked,
                likes_count: wasLiked ? p.likes_count + 1 : p.likes_count - 1,
              }
            : p,
        ),
      );
    }
  };

  // ── Renderers ─────────────────────────────────────────────────────────────────
  const renderPost = ({ item }: { item: Post }) => (
    <View style={styles.postCard}>
      {/* Post Header */}
      <TouchableOpacity
        style={styles.postHeader}
        onPress={() => navigation.navigate("ProfilePage", { user: item.user })}
      >
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>
            {item.user?.name?.charAt(0).toUpperCase() ?? "?"}
          </Text>
        </View>
        <View>
          <Text style={styles.username}>
            {item.user?.username || item.user?.name || "unknown"}
          </Text>
          <Text style={styles.postDate}>
            {new Date(item.created_at).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Media */}
      {item.media_type === "video" && item.video_url ? (
        <FeedVideo
          url={item.video_url}
          style={styles.postImage}
          onPress={() => navigation.navigate("PostDetail", { post: item })}
        />
      ) : item.image_url ? (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate("PostDetail", { post: item })}
        >
          <Image
            source={{ uri: item.image_url }}
            style={styles.postImage}
            contentFit="cover"
            cachePolicy="disk"
            transition={200}
          />
        </TouchableOpacity>
      ) : (
        <View style={styles.postImagePlaceholder}>
          <Text style={styles.placeholderText}>No Image/Video</Text>
        </View>
      )}

      {/* Actions */}
      <View style={styles.postBody}>
        <View style={styles.actionRow}>
          <TouchableOpacity onPress={() => handleLike(item)}>
            <Heart
              color={item.is_liked_by_me ? "#e74c3c" : Colors.text}
              fill={item.is_liked_by_me ? "#e74c3c" : "transparent"}
              size={26}
              style={styles.icon}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate("PostDetail", { post: item })}
          >
            <MessageCircle color={Colors.text} size={26} style={styles.icon} />
          </TouchableOpacity>
          <TouchableOpacity>
            <Send color={Colors.text} size={26} style={styles.icon} />
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
          <TouchableOpacity>
            <Bookmark color={Colors.text} size={26} />
          </TouchableOpacity>
        </View>
        <Text style={styles.likesText}>
          Liked by {item.likes_count.toLocaleString()} people
        </Text>
        {item.comments_count > 0 && (
          <TouchableOpacity
            onPress={() => navigation.navigate("PostDetail", { post: item })}
          >
            <Text
              style={{
                color: Colors.textSecondary,
                marginTop: 4,
                marginBottom: 2,
                fontWeight: "500",
              }}
            >
              Lihat semua {item.comments_count} komentar
            </Text>
          </TouchableOpacity>
        )}
        <Text style={styles.caption} numberOfLines={3}>
          <Text style={styles.usernameText}>
            {item.user?.username || item.user?.name}{" "}
          </Text>
          {item.caption}
        </Text>
        {item.tags && item.tags.length > 0 && (
          <Text style={styles.tags}>{item.tags.join(" ")}</Text>
        )}
      </View>
    </View>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingMore}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  };

  const renderEmpty = () => {
    if (loadingInit) return null;
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No posts yet.</Text>
        <Text style={styles.emptySubText}>
          Be the first to share something!
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.webContainer}>
        {/* Header */}
        <View style={styles.header}>
          <Instagram color={Colors.text} size={30} />
          <Text style={styles.logo}>InstaApp</Text>
          {isAuthenticated ? (
            <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
              <LogOut color={Colors.text} size={24} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => navigation.navigate("Login")}
              style={styles.loginBtn}
            >
              <Text style={styles.loginBtnText}>Log In</Text>
            </TouchableOpacity>
          )}
        </View>

        {loadingInit ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <FlatList
            data={posts}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderPost}
            ListFooterComponent={renderFooter}
            ListEmptyComponent={renderEmpty}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.4}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={Colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Platform.OS === "web" ? "#fafafa" : Colors.background,
    alignItems: "center",
  },
  webContainer: {
    flex: 1,
    width: "100%",
    maxWidth: 600,
    backgroundColor: Colors.background,
    borderLeftWidth: Platform.OS === "web" ? 1 : 0,
    borderRightWidth: Platform.OS === "web" ? 1 : 0,
    borderColor: Colors.border,
  },
  header: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  logo: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.text,
    marginLeft: 10,
    flex: 1,
  },
  logoutBtn: {
    padding: 5,
  },
  loginBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  loginBtnText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 13,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingMore: {
    paddingVertical: 20,
    alignItems: "center",
  },
  emptyContainer: {
    paddingTop: 80,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.text,
  },
  emptySubText: {
    marginTop: 6,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  postCard: {
    marginBottom: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  postHeader: {
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 15,
  },
  username: {
    fontWeight: "bold",
    color: Colors.text,
    fontSize: 13,
  },
  postDate: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  postImage: {
    width: "100%",
    aspectRatio: 1,
  },
  postImagePlaceholder: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    color: Colors.textSecondary,
  },
  postBody: {
    padding: 10,
  },
  actionRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
  icon: {
    marginRight: 15,
  },
  likesText: {
    fontWeight: "bold",
    color: Colors.text,
    fontSize: 13,
    marginBottom: 4,
  },
  caption: {
    fontSize: 13,
    color: Colors.text,
    lineHeight: 18,
  },
  usernameText: {
    fontWeight: "bold",
  },
  tags: {
    marginTop: 4,
    fontSize: 13,
    color: Colors.primary,
  },
});

export default HomeScreen;
