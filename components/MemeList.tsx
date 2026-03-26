import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  Dimensions,
} from "react-native";
import * as MediaLibrary from "expo-media-library";
import { Ionicons } from "@expo/vector-icons";

/* ================= TYPES ================= */

export interface MemeItem {
  image: string;
}

interface MemeListProps {
  onSelectMeme: (meme: MemeItem) => void;
}

/* ================= CONST ================= */

const { width } = Dimensions.get("window");
const IMAGE_SIZE = width / 3 - 4;

/* ================= COMPONENT ================= */

const MemeList: React.FC<MemeListProps> = ({ onSelectMeme }) => {
  const [albums, setAlbums] = useState<MediaLibrary.Album[]>([]);
  const [selectedAlbum, setSelectedAlbum] =
    useState<MediaLibrary.Album | null>(null);
  const [photos, setPhotos] = useState<MediaLibrary.Asset[]>([]);

  /* ================= LOAD ALBUMS ================= */
  useEffect(() => {
    const loadAlbums = async () => {
      try {
        const { status } =
          await MediaLibrary.requestPermissionsAsync();

        if (status !== "granted") {
          Alert.alert(
            "Thiếu quyền",
            "Vào Cài đặt > Ứng dụng > MissionApp > Ảnh > Cho phép"
          );
          return;
        }

        const albumList = await MediaLibrary.getAlbumsAsync({
          includeSmartAlbums: true,
        });

        setAlbums(albumList);
      } catch (err) {
        console.log("LOAD ALBUM ERROR:", err);
      }
    };

    loadAlbums();
  }, []);

  /* ================= LOAD ALL PHOTOS (RECENTS) ================= */
  const loadAllPhotos = async () => {
    try {
      const result = await MediaLibrary.getAssetsAsync({
        mediaType: MediaLibrary.MediaType.photo,
        first: 500,
        sortBy: [[MediaLibrary.SortBy.creationTime, false]],
      });

      setSelectedAlbum({
        id: "ALL",
        title: "Tất cả ảnh",
        assetCount: result.assets.length,
      } as MediaLibrary.Album);

      setPhotos(result.assets);
    } catch (err) {
      console.log("LOAD ALL PHOTOS ERROR:", err);
    }
  };

  /* ================= LOAD PHOTOS BY ALBUM ================= */
  const loadPhotos = async (album: MediaLibrary.Album) => {
    try {
      setSelectedAlbum(album);

      const result = await MediaLibrary.getAssetsAsync({
        album,
        mediaType: MediaLibrary.MediaType.photo,
        first: 300,
        sortBy: [[MediaLibrary.SortBy.creationTime, false]],
      });

      setPhotos(result.assets);
    } catch (err) {
      console.log("LOAD PHOTOS ERROR:", err);
    }
  };

  /* ================= ALBUM LIST ================= */
  if (!selectedAlbum) {
    return (
      <FlatList
        data={[
          {
            id: "ALL",
            title: "Tất cả ảnh",
            assetCount: 0,
          } as MediaLibrary.Album,
          ...albums,
        ]}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.albumList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.albumItem}
            activeOpacity={0.8}
            onPress={() =>
              item.id === "ALL"
                ? loadAllPhotos()
                : loadPhotos(item)
            }
          >
            <Ionicons
              name="images-outline"
              size={22}
              color="#1890ff"
            />
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.albumName}>
                {item.title}
              </Text>
              {item.assetCount > 0 && (
                <Text style={styles.albumCount}>
                  {item.assetCount} ảnh
                </Text>
              )}
            </View>
          </TouchableOpacity>
        )}
      />
    );
  }

  /* ================= PHOTO GRID ================= */
  return (
    <View style={{ flex: 1 }}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            setSelectedAlbum(null);
            setPhotos([]);
          }}
        >
          <Ionicons name="arrow-back" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {selectedAlbum.title}
        </Text>
      </View>

      <FlatList
        data={photos}
        keyExtractor={(item) => item.id}
        numColumns={3}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              onSelectMeme({ image: item.uri })
            }
          >
            <Image
              source={{ uri: item.uri }}
              style={styles.image}
            />
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

export default MemeList;

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  albumList: {
    padding: 10,
  },
  albumItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderColor: "#ddd",
  },
  albumName: {
    fontSize: 16,
    fontWeight: "500",
  },
  albumCount: {
    fontSize: 12,
    color: "#888",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderBottomWidth: 0.5,
    borderColor: "#ddd",
  },
  headerTitle: {
    marginLeft: 10,
    fontSize: 16,
    fontWeight: "600",
  },
  image: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    margin: 2,
    backgroundColor: "#eee",
  },
});
