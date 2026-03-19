import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
  Modal,
  FlatList,
  TextInput,
  KeyboardAvoidingView,
  Keyboard,
  ActivityIndicator,
  DeviceEventEmitter,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  MoreVertical,
  ArrowLeft,
  X,
  Edit,
  Trash2,
  Archive,
  EyeOff,
  MessageSquareOff,
  Download,
  Facebook,
  QrCode,
  RefreshCw,
  BookmarkX,
  MonitorPlay,
  Maximize,
  BarChart2,
  XCircle,
  MinusCircle,
} from "lucide-react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import Toast from "react-native-toast-message";

import { useAuthStore } from "../../store/useAuthStore";
import postService, { Post, Comment } from "../../services/post.service";
import { Colors } from "../../constants/Colors";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const PostDetailScreen = ({ route, navigation }: any) => {
  const { post: initialPost } = route.params as { post: Post };
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();

  const [post, setPost] = useState<Post>(initialPost);
  const [isLiked, setIsLiked] = useState<boolean>(
    initialPost.is_liked_by_me ?? false,
  );
  const [likesCount, setLikesCount] = useState<number>(
    initialPost.likes_count ?? 0,
  );
  const [commentsCount, setCommentsCount] = useState<number>(
    initialPost.comments_count ?? 0,
  );

  // ── Comments state ───────────────────────────────────────────────
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  // ── Action Menu state ─────────────────────────────────────────────
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // ── Video setup ──────────────────────────────────────────────────
  const isVideo =
    post.media_type === "video" ||
    (post.video_url !== null && post.video_url !== undefined);
  const mediaUrl = isVideo ? post.video_url : post.image_url;

  const videoPlayer = useVideoPlayer(mediaUrl ?? "", (player) => {
    player.loop = true;
    player.play();
  });

  // ── Handlers ─────────────────────────────────────────────────────
  const handleLike = async () => {
    if (!user) {
      Toast.show({
        type: "error",
        text1: "Oops!",
        text2: "Anda harus login untuk menyukai postingan.",
      });
      return;
    }
    const previousLikeStatus = isLiked;
    setIsLiked(!isLiked);
    setLikesCount((prev) => (isLiked ? prev - 1 : prev + 1));

    try {
      const res = await postService.toggleLike(post.id);
      setIsLiked(res.is_liked_by_me);
      DeviceEventEmitter.emit("post_updated", {
        postId: post.id,
        is_liked_by_me: res.is_liked_by_me,
        likes_count: isLiked ? post.likes_count - 1 : post.likes_count + 1,
      });
    } catch (e) {
      console.error(e);
      setIsLiked(previousLikeStatus); // revert on error
      setLikesCount((prev) => (previousLikeStatus ? prev + 1 : prev - 1));
      DeviceEventEmitter.emit("post_updated", {
        postId: post.id,
        is_liked_by_me: previousLikeStatus,
        likes_count: previousLikeStatus
          ? post.likes_count + 1
          : post.likes_count - 1,
      });
    }
  };

  const openComments = async () => {
    setShowComments(true);
    setLoadingComments(true);
    try {
      const data = await postService.getComments(post.id);
      setComments(data);
    } catch (e) {
      console.error(e);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Gagal memuat komentar.",
      });
    } finally {
      setLoadingComments(false);
    }
  };

  const submitComment = async () => {
    if (!user) {
      Toast.show({
        type: "error",
        text1: "Oops!",
        text2: "Anda harus login untuk berkomentar.",
      });
      return;
    }
    if (!commentText.trim()) return;

    setSubmittingComment(true);
    Keyboard.dismiss();
    try {
      const newComment = await postService.addComment(
        post.id,
        commentText.trim(),
      );
      setComments([newComment, ...comments]);
      setCommentText("");
      setCommentsCount((c) => c + 1);
      DeviceEventEmitter.emit("post_updated", {
        postId: post.id,
        comments_count: commentsCount + 1,
      });
    } catch (e) {
      console.error(e);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Gagal mengirim komentar.",
      });
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeletePost = async () => {
    setDeleting(true);
    try {
      await postService.deletePost(post.id);
      Toast.show({
        type: "success",
        text1: "Dihapus",
        text2: "Postingan telah berhasil dihapus.",
      });
      DeviceEventEmitter.emit("post_updated", {
        postId: post.id,
        deleted: true,
      });
      setShowActionMenu(false);
      navigation.goBack();
    } catch (e) {
      console.error(e);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Gagal menghapus postingan.",
      });
    } finally {
      setDeleting(false);
    }
  };

  // ── Render Action Menu Modal ──────────────────────────────────────
  const renderActionMenuModal = () => (
    <Modal
      visible={showActionMenu}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowActionMenu(false)}
    >
      <View style={styles.modalBg}>
        <TouchableOpacity
          style={styles.modalOverlayClose}
          activeOpacity={1}
          onPress={() => setShowActionMenu(false)}
        />
        <View
          style={[
            styles.actionSheet,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}
        >
          <View style={styles.dragBar} />

          {/* Top Row Circular Actions */}
          <View style={styles.topActionRow}>
            <View style={styles.topActionItem}>
              <View style={[styles.topActionCircle, { borderColor: "#ddd" }]}>
                <BookmarkX color={Colors.textSecondary} size={24} />
              </View>
              <Text style={styles.topActionLabel}>Batal simpan</Text>
            </View>
            <View style={styles.topActionItem}>
              <View style={[styles.topActionCircle, { borderColor: "#ddd" }]}>
                <RefreshCw color={Colors.textSecondary} size={24} />
              </View>
              <Text style={styles.topActionLabel}>Remix</Text>
            </View>
            <View style={styles.topActionItem}>
              <View style={[styles.topActionCircle, { borderColor: "#ddd" }]}>
                <QrCode color={Colors.textSecondary} size={24} />
              </View>
              <Text style={styles.topActionLabel}>kode QR</Text>
            </View>
          </View>

          <View style={styles.actionDivider} />

          <FlatList
            data={[
              {
                id: "fb",
                icon: Facebook,
                label: "Bagikan ke Facebook",
                color: Colors.textSecondary,
              },
              {
                id: "archive",
                icon: Archive,
                label: "Arsipkan",
                color: Colors.textSecondary,
              },
              {
                id: "hide_likes",
                icon: EyeOff,
                label: "Sembunyikan jumlah suka untuk orang lain",
                color: Colors.textSecondary,
              },
              {
                id: "hide_shares",
                icon: Send,
                label: "Sembunyikan jumlah bagikan",
                color: Colors.textSecondary,
              },
              {
                id: "disable_comments",
                icon: MessageSquareOff,
                label: "Nonaktifkan komentar",
                color: Colors.textSecondary,
              },
              {
                id: "enable_download",
                icon: Download,
                label: "Aktifkan pengunduhan",
                color: Colors.textSecondary,
              },
              {
                id: "edit",
                icon: Edit,
                label: "Edit",
                color: Colors.text,
                active: true,
              },
              {
                id: "link_reel",
                icon: MonitorPlay,
                label: "Tautkan reel",
                color: Colors.textSecondary,
              },
              {
                id: "adjust_preview",
                icon: Maximize,
                label: "Sesuaikan pratinjau",
                color: Colors.textSecondary,
              },
              {
                id: "insight",
                icon: BarChart2,
                label: "Lihat insight",
                color: Colors.textSecondary,
              },
              {
                id: "disable_reuse",
                icon: XCircle,
                label: "Nonaktifkan penggunaan ulang",
                color: Colors.textSecondary,
              },
              {
                id: "remove_grid",
                icon: MinusCircle,
                label: "Hapus dari kisi utama",
                color: Colors.textSecondary,
              },
              {
                id: "delete",
                icon: Trash2,
                label: "Hapus",
                color: "#e74c3c",
                active: true,
              },
            ]}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.actionMenuItem}
                onPress={() => {
                  if (item.id === "delete") handleDeletePost();
                  else if (item.id === "edit") setShowActionMenu(false); // Add edit logic later
                }}
                disabled={!item.active}
              >
                <item.icon color={item.color} size={24} />
                <Text style={[styles.actionMenuLabel, { color: item.color }]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            )}
            showsVerticalScrollIndicator={false}
          />

          {deleting && (
            <View style={styles.deletingOverlay}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );

  // ── Render Comments Modal ────────────────────────────────────────
  const renderCommentsModal = () => (
    <Modal
      visible={showComments}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowComments(false)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.modalBg}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalOverlayClose}
            onPress={() => setShowComments(false)}
          />
          <View
            style={[styles.bottomSheet, { paddingBottom: insets.bottom || 20 }]}
          >
            {/* Handle Drag bar */}
            <View style={styles.dragBar} />
            <Text style={styles.modalTitle}>Komentar</Text>

            {loadingComments ? (
              <ActivityIndicator
                style={{ marginTop: 20 }}
                color={Colors.primary}
              />
            ) : (
              <FlatList
                data={comments}
                keyExtractor={(item) => String(item.id)}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ padding: 15 }}
                renderItem={({ item }) => (
                  <View style={styles.commentItem}>
                    <View style={styles.commentAvatar}>
                      <Text style={styles.commentAvatarText}>
                        {item.user?.name?.charAt(0).toUpperCase() ?? "?"}
                      </Text>
                    </View>
                    <View style={styles.commentBody}>
                      <Text style={styles.commentUsername}>
                        {item.user?.username || item.user?.name}
                      </Text>
                      <Text style={styles.commentContent}>{item.content}</Text>
                    </View>
                  </View>
                )}
                ListEmptyComponent={
                  <Text style={styles.emptyComment}>Belum ada komentar.</Text>
                }
              />
            )}

            {/* Input Box */}
            <View style={styles.commentInputWrapper}>
              <View style={styles.commentAvatarSmall}>
                <Text style={styles.commentAvatarTextSmall}>
                  {user?.name?.charAt(0).toUpperCase() ?? "?"}
                </Text>
              </View>
              <TextInput
                style={styles.commentInput}
                placeholder={`Tambahkan komentar sebagai ${user?.username || user?.name || "Tamu"}...`}
                placeholderTextColor={Colors.textSecondary}
                value={commentText}
                onChangeText={setCommentText}
                editable={!!user}
              />
              {submittingComment ? (
                <ActivityIndicator
                  size="small"
                  color={Colors.primary}
                  style={{ marginRight: 10 }}
                />
              ) : (
                <TouchableOpacity
                  onPress={submitComment}
                  disabled={!commentText.trim() || !user}
                >
                  <Text
                    style={[
                      styles.submitCommentBtn,
                      { opacity: commentText.trim() && user ? 1 : 0.4 },
                    ]}
                  >
                    Kirim
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <View style={styles.webContainer}>
        {Platform.OS === "ios" && <StatusBar style="light" />}

        {/* Media Background */}
        {mediaUrl ? (
          isVideo ? (
            <VideoView
              player={videoPlayer}
              style={styles.fullMedia}
              contentFit="cover"
            />
          ) : (
            <Image
              source={{ uri: mediaUrl }}
              style={styles.fullMedia}
              contentFit="cover"
              cachePolicy="disk"
              transition={200}
            />
          )
        ) : (
          <View
            style={[
              styles.fullMedia,
              {
                backgroundColor: "#333",
                justifyContent: "center",
                alignItems: "center",
              },
            ]}
          >
            <Text style={{ color: "#fff" }}>No Media</Text>
          </View>
        )}

        {/* Dark overlay for text readability */}
        <View style={styles.overlay} />

        {/* Header / Back button */}
        <View style={[styles.headerExt, { top: insets.top || 20 }]}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.goBack()}
          >
            <ArrowLeft color="#fff" size={28} />
          </TouchableOpacity>
          {post.user?.id === user?.id && (
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => setShowActionMenu(true)}
            >
              <MoreVertical color="#fff" size={28} />
            </TouchableOpacity>
          )}
        </View>

        {/* Right side floating actions */}
        <View style={styles.actionsRight}>
          <TouchableOpacity
            style={styles.actionIconWrapper}
            onPress={handleLike}
          >
            <Heart
              color={isLiked ? "#e74c3c" : "#fff"}
              fill={isLiked ? "#e74c3c" : "transparent"}
              size={32}
            />
            <Text style={styles.actionCount}>{likesCount}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionIconWrapper}
            onPress={openComments}
          >
            <MessageCircle color="#fff" size={32} />
            <Text style={styles.actionCount}>{commentsCount}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionIconWrapper}>
            <Send color="#fff" size={30} />
            <Text style={styles.actionCount}>Bagikan</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionIconWrapper}>
            <Bookmark color="#fff" size={30} />
            <Text style={styles.actionCount}>Simpan</Text>
          </TouchableOpacity>
        </View>

        {/* Bottom left info (Avatar, Username, Caption) */}
        <View style={[styles.bottomInfo, { bottom: insets.bottom || 20 }]}>
          <View style={styles.userRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {post.user?.name?.charAt(0).toUpperCase() ?? "?"}
              </Text>
            </View>
            <Text style={styles.username}>
              {post.user?.username || post.user?.name}
            </Text>
            {post.user?.id !== user?.id && (
              <TouchableOpacity style={styles.followBtn}>
                <Text style={styles.followBtnText}>Ikuti</Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.caption} numberOfLines={2}>
            {post.caption}
          </Text>

          {post.tags && post.tags.length > 0 && (
            <Text style={styles.captionTags}>{post.tags.join(" ")}</Text>
          )}
        </View>

        {renderCommentsModal()}
        {renderActionMenuModal()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Platform.OS === "web" ? "#000" : "#000",
    alignItems: "center",
  },
  webContainer: {
    flex: 1,
    width: "100%",
    maxWidth: 600,
    backgroundColor: "#000",
    position: "relative",
    overflow: "hidden",
  },
  fullMedia: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.2)", // gentle dark overlay for text visibility
    height: "100%",
  },
  headerExt: {
    position: "absolute",
    left: 15,
    right: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 10,
  },
  iconBtn: {
    padding: 5,
  },
  actionsRight: {
    position: "absolute",
    right: 10,
    bottom: 120,
    alignItems: "center",
    zIndex: 10,
  },
  actionIconWrapper: {
    alignItems: "center",
    marginBottom: 20,
  },
  actionCount: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 4,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  bottomInfo: {
    position: "absolute",
    left: 15,
    right: 70, // leave space for right actions
    zIndex: 10,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  avatarText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  username: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  followBtn: {
    marginLeft: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#fff",
  },
  followBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  caption: {
    color: "#fff",
    fontSize: 14,
    lineHeight: 20,
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  captionTags: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 4,
  },

  // ── Comments Bottom Sheet styles ──
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "transparent",
  },
  modalOverlayClose: {
    ...StyleSheet.absoluteFillObject,
  },
  bottomSheet: {
    backgroundColor: "#fff", // Use #222 for dark mode, but keeping standard
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "75%",
    minHeight: "50%",
  },
  dragBar: {
    width: 40,
    height: 4,
    backgroundColor: "#ccc",
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 10,
  },
  modalTitle: {
    textAlign: "center",
    fontWeight: "700",
    fontSize: 16,
    color: Colors.text,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
    paddingBottom: 15,
  },
  emptyComment: {
    textAlign: "center",
    marginTop: 20,
    color: Colors.textSecondary,
  },
  commentItem: {
    flexDirection: "row",
    marginBottom: 15,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.secondary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  commentAvatarText: {
    color: "#fff",
    fontWeight: "bold",
  },
  commentBody: {
    flex: 1,
  },
  commentUsername: {
    fontWeight: "bold",
    fontSize: 13,
    color: Colors.text,
    marginBottom: 2,
  },
  commentContent: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },
  commentInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderTopWidth: 0.5,
    borderTopColor: Colors.border,
    backgroundColor: "#fff",
  },
  commentAvatarSmall: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  commentAvatarTextSmall: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 12,
  },
  commentInput: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 15,
    marginRight: 10,
    backgroundColor: Colors.surface,
  },
  submitCommentBtn: {
    color: Colors.primary,
    fontWeight: "bold",
  },

  // ── Action Sheet styles ──
  actionSheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "85%",
    minHeight: "40%",
  },
  topActionRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 20,
  },
  topActionItem: {
    alignItems: "center",
    width: 80,
  },
  topActionCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  topActionLabel: {
    fontSize: 12,
    color: Colors.text,
    textAlign: "center",
  },
  actionDivider: {
    height: 0.5,
    backgroundColor: Colors.border,
    marginHorizontal: 15,
  },
  actionMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  actionMenuLabel: {
    fontSize: 16,
    marginLeft: 15,
    fontWeight: "500",
  },
  deletingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.7)",
    justifyContent: "center",
    alignItems: "center",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
});

export default PostDetailScreen;
