import { createClient } from "../server";

export async function getSports() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("sports")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    console.error("Unable to retrieve sports:", error);

    throw new Error("Unable to retrieve sports.");
  }

  return data ?? [];
}

export type Sport = Awaited<
  ReturnType<typeof getSports>
>[number];