"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";

export default function RoomsPage() {
  const router = useRouter();
  const { token, user, hydrate, logout } = useAuthStore();
  const [roomId, setRoomId] = useState("");

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!token) router.replace("/login");
  }, [token, router]);

  function handleJoin(e: FormEvent) {
    e.preventDefault();
    const id = roomId.trim();
    if (!id) return;
    router.push(`/rooms/${encodeURIComponent(id)}`);
  }

  function handleLogout() {
    logout();
    router.push("/login");
  }

  if (!token) return null;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 gap-8">
      <div className="flex w-full max-w-sm justify-between items-center">
        <span className="text-gray-400 text-sm truncate">{user?.email}</span>
        <button
          onClick={handleLogout}
          className="text-sm text-red-400 hover:text-red-300"
        >
          Log out
        </button>
      </div>

      <div className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold text-center">Join a Room</h1>
        <form onSubmit={handleJoin} className="space-y-3">
          <input
            type="text"
            placeholder="Room ID (e.g. my-room)"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            required
            className="w-full rounded-lg bg-gray-800 px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            className="w-full rounded-lg bg-indigo-600 py-2 font-semibold hover:bg-indigo-500"
          >
            Join / Create Room
          </button>
        </form>
        <p className="text-center text-xs text-gray-500">
          Share the Room ID with others to invite them.
        </p>
      </div>
    </div>
  );
}
