"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function OnboardingWrapper() {
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const checkProfile = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
        const { data } = await supabase.from("profiles").select("weight_kg, height_cm").eq("id", user.id).single();
        if (data && (!data.weight_kg || !data.height_cm)) {
          setNeedsOnboarding(true);
        }
      }
    };
    checkProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    try {
      setLoading(true);
      const supabase = createClient();
      await supabase.from("profiles").update({
        weight_kg: Number(weight),
        height_cm: Number(height),
      }).eq("id", user.id);
      
      window.location.reload();
    } catch (error) {
      console.error("Failed to update profile", error);
    } finally {
      setLoading(false);
    }
  };

  if (!needsOnboarding || !user) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card text-card-foreground border rounded-2xl max-w-md w-full p-6 shadow-xl animate-in fade-in zoom-in duration-300">
        <h2 className="text-2xl font-bold mb-2">Welcome to CalTrack!</h2>
        <p className="text-muted-foreground mb-6">
          Before we start, please enter your weight and height to help us calculate your BMR and tailor your wellness insights.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Weight (kg)</label>
            <input
              type="number"
              required
              min="20"
              max="300"
              step="0.1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="e.g. 75"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Height (cm)</label>
            <input
              type="number"
              required
              min="50"
              max="300"
              step="1"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="e.g. 180"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !weight || !height}
            className="w-full bg-primary text-primary-foreground font-medium rounded-lg py-3 mt-4 transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Saving..." : "Continue"}
          </button>
        </form>
      </div>
    </div>
  );
}
