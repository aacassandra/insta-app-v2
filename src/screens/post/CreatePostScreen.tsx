import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as ImagePicker from "expo-image-picker";
import { useVideoPlayer, VideoView } from "expo-video";
import {
  Image as ImageIcon,
  Video as VideoIcon,
  X,
  Send,
} from "lucide-react-native";
import Toast from "react-native-toast-message";
import { Colors } from "../../constants/Colors";
import postService from "../../services/post.service";

const CreatePostScreen = ({ navigation }: any) => {
  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState("");
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null);
  const [loading, setLoading] = useState(false);

  // expo-video player — only active when a video is selected
  const videoPlayer = useVideoPlayer(mediaUri ?? "", (player) => {
    player.loop = true;
    player.play();
  });

  const requestPermissions = async () => {
    if (Platform.OS !== "web") {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Toast.show({
          type: "error",
          text1: "Permission Denied",
          text2: "We need access to your media library.",
        });
        return false;
      }
    }
    return true;
  };

  const pickImage = async () => {
    const ok = await requestPermissions();
    if (!ok) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      setMediaUri(result.assets[0].uri);
      setMediaType("image");
    }
  };

  const pickVideo = async () => {
    const ok = await requestPermissions();
    if (!ok) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      allowsEditing: true,
      videoMaxDuration: 60, // max 60 seconds
    });

    if (!result.canceled && result.assets[0]) {
      setMediaUri(result.assets[0].uri);
      setMediaType("video");
    }
  };

  const clearMedia = () => {
    setMediaUri(null);
    setMediaType(null);
  };

  const handleSubmit = async () => {
    if (!caption.trim()) {
      Toast.show({
        type: "error",
        text1: "Caption diperlukan",
        text2: "Tulis sesuatu untuk postingan ini.",
      });
      return;
    }

    setLoading(true);

    try {
      const post = await postService.createPost({
        caption: caption.trim(),
        tags: tags.trim() || undefined,
        imageUri: mediaType === "image" ? (mediaUri ?? undefined) : undefined,
        videoUri: mediaType === "video" ? (mediaUri ?? undefined) : undefined,
      });

      Toast.show({
        type: "success",
        text1: "Berhasil diposting! 🎉",
        text2: "Postingan Anda sudah tampil di feed.",
      });

      // Reset form and go back to feed
      setCaption("");
      setTags("");
      setMediaUri(null);
      setMediaType(null);
      navigation.goBack();
    } catch (error: any) {
      console.error("[CreatePost Error]:", error);
      const errData = error.response?.data;
      let msg = error.message || "Gagal memposting, coba lagi.";
      if (errData) {
        const firstKey = Object.keys(errData)[0];
        if (Array.isArray(errData[firstKey])) msg = errData[firstKey][0];
        else if (typeof errData.message === "string") msg = errData.message;
      }
      Toast.show({ type: "error", text1: "Gagal Posting", text2: msg });
    } finally {
      setLoading(false);
    }
  };

  const isSubmittable = caption.trim().length > 0 && !loading;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.webContainer}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.headerBtn}
          >
            <X color={Colors.text} size={24} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Post</Text>
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={!isSubmittable}
            style={[styles.shareBtn, !isSubmittable && { opacity: 0.4 }]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Text style={styles.shareBtnText}>Share</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
        >
          {/* Media Preview */}
          {mediaUri ? (
            <View style={styles.mediaPreviewWrapper}>
              {mediaType === "image" ? (
                <Image
                  source={{ uri: mediaUri }}
                  style={styles.mediaPreview}
                  resizeMode="cover"
                />
              ) : (
                <VideoView
                  player={videoPlayer}
                  style={styles.mediaPreview}
                  nativeControls
                  contentFit="cover"
                />
              )}
              <TouchableOpacity
                style={styles.clearMediaBtn}
                onPress={clearMedia}
              >
                <X color="#fff" size={18} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.mediaPicker}>
              <TouchableOpacity
                style={styles.mediaPickerBtn}
                onPress={pickImage}
              >
                <ImageIcon color={Colors.primary} size={32} />
                <Text style={styles.mediaPickerText}>Pilih Foto</Text>
              </TouchableOpacity>
              <View style={styles.mediaDivider} />
              <TouchableOpacity
                style={styles.mediaPickerBtn}
                onPress={pickVideo}
              >
                <VideoIcon color={Colors.secondary} size={32} />
                <Text style={styles.mediaPickerText}>Pilih Video</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Caption */}
          <TextInput
            style={styles.captionInput}
            placeholder="Write a caption..."
            placeholderTextColor={Colors.textSecondary}
            value={caption}
            onChangeText={setCaption}
            multiline
            maxLength={2200}
          />

          <Text style={styles.charCount}>{caption.length}/2200</Text>

          {/* Tags */}
          <View style={styles.tagsSection}>
            <Text style={styles.tagsLabel}>Tags</Text>
            <TextInput
              style={styles.tagsInput}
              placeholder="#expo, #laravel, #reactnative"
              placeholderTextColor={Colors.textSecondary}
              value={tags}
              onChangeText={setTags}
              autoCapitalize="none"
            />
            <Text style={styles.tagsHint}>
              Pisahkan dengan koma. Contoh: #expo, #laravel
            </Text>
          </View>
        </ScrollView>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  headerBtn: {
    padding: 4,
    width: 60,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text,
  },
  shareBtn: {
    width: 60,
    alignItems: "flex-end",
  },
  shareBtnText: {
    color: Colors.primary,
    fontWeight: "700",
    fontSize: 16,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingBottom: 40,
  },
  mediaPreviewWrapper: {
    position: "relative",
    width: "100%",
    aspectRatio: 1,
    backgroundColor: Colors.surface,
  },
  mediaPreview: {
    width: "100%",
    height: "100%",
  },
  clearMediaBtn: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 20,
    padding: 6,
  },
  mediaPicker: {
    flexDirection: "row",
    height: 160,
    margin: 15,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: "dashed",
    overflow: "hidden",
  },
  mediaPickerBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  mediaDivider: {
    width: 1,
    backgroundColor: Colors.border,
  },
  mediaPickerText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: "600",
  },
  captionInput: {
    marginHorizontal: 15,
    marginTop: 15,
    minHeight: 100,
    fontSize: 15,
    color: Colors.text,
    textAlignVertical: "top",
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
    paddingBottom: 10,
  },
  charCount: {
    textAlign: "right",
    marginHorizontal: 15,
    marginTop: 4,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  tagsSection: {
    marginHorizontal: 15,
    marginTop: 20,
  },
  tagsLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: 8,
  },
  tagsInput: {
    height: 44,
    borderWidth: 0.5,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    color: Colors.text,
    fontSize: 14,
    backgroundColor: Colors.surface,
  },
  tagsHint: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 5,
  },
});

export default CreatePostScreen;
