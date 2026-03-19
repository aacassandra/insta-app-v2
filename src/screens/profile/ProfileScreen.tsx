import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Platform,
  ActivityIndicator,
  Dimensions,
  DeviceEventEmitter,
  RefreshControl,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  Grid3x3,
  LogOut,
  Settings,
  ArrowLeft,
  PlayCircle,
} from "lucide-react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { Colors } from "../../constants/Colors";
import { useAuthStore } from "../../store/useAuthStore";
import postService, { Post } from "../../services/post.service";

const SCREEN_WIDTH = Dimensions.get("window").width;
const CONTAINER_WIDTH =
  Platform.OS === "web" ? Math.min(600, SCREEN_WIDTH) : SCREEN_WIDTH;
const GRID_ITEM_SIZE = (CONTAINER_WIDTH - 2) / 3; // 2px for gaps

const GridVideo = ({ url, style }: any) => {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.pause();
  });
  return (
    <View style={style}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
      />
      <View
        style={{
          ...StyleSheet.absoluteFillObject,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "rgba(0,0,0,0.1)",
        }}
      >
        <PlayCircle color="white" size={24} />
      </View>
    </View>
  );
};

const ProfileScreen = ({ navigation, route }: any) => {
  const { user: authUser, logout } = useAuthStore();

  const profileUser = route?.params?.user || authUser;
  const isMyProfile = authUser?.id === profileUser?.id;

  const [posts, setPosts] = useState<Post[]>([]);
  const [totalPosts, setTotalPosts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchMyPosts = useCallback(async () => {
    if (!profileUser?.id) return;
    try {
      const data = await postService.getFeed(1, profileUser.id, 30); // load up to 30 for grid
      setPosts(data.data);
      setTotalPosts(data.total);
    } catch (e) {
      console.error("Failed to load user posts:", e);
    } finally {
      setLoading(false);
    }
  }, [profileUser?.id]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchMyPosts();
    setRefreshing(false);
  }, [fetchMyPosts]);

  useEffect(() => {
    fetchMyPosts();

    const subscription = DeviceEventEmitter.addListener(
      "post_updated",
      (updates) => {
        setPosts((prevPosts) => {
          if (updates.deleted) {
            setTotalPosts((prev) => Math.max(0, prev - 1));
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
  }, [fetchMyPosts]);

  // ── Header component (Profile info section) ───────────────────────────────
  const ListHeader = () => (
    <View style={styles.profileSection}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {!isMyProfile && (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{ marginRight: 15 }}
            >
              <ArrowLeft color={Colors.text} size={28} />
            </TouchableOpacity>
          )}
          <Text style={styles.topUsername}>
            {profileUser?.username || profileUser?.name || "My Profile"}
          </Text>
        </View>
        <View style={styles.topActions}>
          {isMyProfile && (
            <TouchableOpacity style={styles.topActionBtn}>
              <Settings color={Colors.text} size={24} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Avatar + Stats Row */}
      <View style={styles.avatarStatsRow}>
        {/* Avatar */}
        <View style={styles.avatarWrapper}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {profileUser?.name?.charAt(0).toUpperCase() ?? "?"}
            </Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{totalPosts}</Text>
            <Text style={styles.statLabel}>posts</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>followers</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>following</Text>
          </View>
        </View>
      </View>

      {/* Name + Bio */}
      <View style={styles.bioSection}>
        <Text style={styles.displayName}>{profileUser?.name}</Text>
        <Text style={styles.bioText}>
          {profileUser?.username
            ? `@${profileUser.username}`
            : profileUser?.email}
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        {isMyProfile ? (
          <>
            <TouchableOpacity style={styles.editBtn}>
              <Text style={styles.editBtnText}>Edit profil</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.editBtn}>
              <Text style={styles.editBtnText}>Bagikan profil</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.logoutIconBtn} onPress={logout}>
              <LogOut color={Colors.text} size={18} />
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            style={[styles.editBtn, { backgroundColor: Colors.primary }]}
          >
            <Text style={[styles.editBtnText, { color: "#fff" }]}>Ikuti</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Grid Tab indicator */}
      <View style={styles.tabBar}>
        <View style={styles.activeTab}>
          <Grid3x3 color={Colors.text} size={22} />
        </View>
      </View>
    </View>
  );

  // ── Grid item ──────────────────────────────────────────────────────────────
  const renderGridItem = ({ item, index }: { item: Post; index: number }) => {
    const isMiddle = index % 3 === 1;
    return (
      <TouchableOpacity
        style={[styles.gridItem, isMiddle && styles.gridItemMiddle]}
        activeOpacity={0.8}
        onPress={() => navigation.navigate("PostDetail", { post: item })}
      >
        {item.media_type === "video" && item.video_url ? (
          <GridVideo url={item.video_url} style={styles.gridImage} />
        ) : item.image_url ? (
          <Image
            source={{ uri: item.image_url }}
            style={styles.gridImage}
            contentFit="cover"
            cachePolicy="disk"
            transition={200}
          />
        ) : (
          <View style={[styles.gridImage, styles.gridImageEmpty]}>
            <Text style={{ color: Colors.textSecondary, fontSize: 11 }}>
              No media
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.webContainer}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <FlatList
            data={posts}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderGridItem}
            numColumns={3}
            ListHeaderComponent={<ListHeader />}
            ListEmptyComponent={
              <View style={styles.emptyGrid}>
                <Text style={styles.emptyText}>Belum ada postingan</Text>
              </View>
            }
            columnWrapperStyle={styles.columnWrapper}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[Colors.primary]}
                tintColor={Colors.primary}
              />
            }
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  // ── Profile section ────────────────────────────────────────────────────────
  profileSection: {
    paddingBottom: 4,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  topUsername: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.text,
  },
  topActions: {
    flexDirection: "row",
    gap: 12,
  },
  topActionBtn: {
    padding: 4,
  },

  // ── Avatar + stats ─────────────────────────────────────────────────────────
  avatarStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingTop: 16,
    paddingBottom: 12,
  },
  avatarWrapper: {
    position: "relative",
    marginRight: 24,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#c13584", // gradient effect approximation
  },
  avatarText: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
  },
  statsRow: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statItem: {
    alignItems: "center",
  },
  statNumber: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.text,
    marginTop: 2,
  },

  // ── Bio ────────────────────────────────────────────────────────────────────
  bioSection: {
    paddingHorizontal: 15,
    marginBottom: 12,
    gap: 2,
  },
  displayName: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.text,
  },
  bioText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },

  // ── Action buttons ─────────────────────────────────────────────────────────
  actionButtons: {
    flexDirection: "row",
    paddingHorizontal: 15,
    gap: 8,
    marginBottom: 16,
  },
  editBtn: {
    flex: 1,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.surface,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.text,
  },
  logoutIconBtn: {
    width: 36,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },

  // ── Tab bar ────────────────────────────────────────────────────────────────
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 0.5,
    borderTopColor: Colors.border,
  },
  activeTab: {
    flex: 1,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.text,
  },

  // ── Grid ──────────────────────────────────────────────────────────────────
  columnWrapper: {
    gap: 1,
    marginBottom: 1,
  },
  gridItem: {
    width: GRID_ITEM_SIZE,
    height: GRID_ITEM_SIZE,
  },
  gridItemMiddle: {
    // center item in a row of 3
  },
  gridImage: {
    width: "100%",
    height: "100%",
  },
  gridImageEmpty: {
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyGrid: {
    paddingTop: 40,
    alignItems: "center",
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
});

export default ProfileScreen;
