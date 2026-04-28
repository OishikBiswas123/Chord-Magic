import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type Song = {
  id: string;
  title: string;
  content: string;
  createdAt: number;
};

const STORAGE_KEY = "@chord-transposer/library";

type Ctx = {
  songs: Song[];
  ready: boolean;
  saveSong: (title: string, content: string) => Promise<Song>;
  deleteSong: (id: string) => Promise<void>;
};

const LibraryContext = createContext<Ctx>({
  songs: [],
  ready: false,
  saveSong: async () => ({ id: "", title: "", content: "", createdAt: 0 }),
  deleteSong: async () => {},
});

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [songs, setSongs] = useState<Song[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setSongs(parsed);
        }
      } catch {}
      setReady(true);
    })();
  }, []);

  const persist = useCallback(async (next: Song[]) => {
    setSongs(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const saveSong = useCallback(
    async (title: string, content: string) => {
      const song: Song = {
        id: genId(),
        title: title.trim() || "Untitled",
        content,
        createdAt: Date.now(),
      };
      const next = [song, ...songs];
      await persist(next);
      return song;
    },
    [songs, persist],
  );

  const deleteSong = useCallback(
    async (id: string) => {
      const next = songs.filter((s) => s.id !== id);
      await persist(next);
    },
    [songs, persist],
  );

  return (
    <LibraryContext.Provider value={{ songs, ready, saveSong, deleteSong }}>
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  return useContext(LibraryContext);
}
