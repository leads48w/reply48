import {chooseExperience} from "@/app/onboarding/actions";

export function ExperienceChoice() {
  return <form action={chooseExperience} className="my-4 grid gap-3 sm:grid-cols-2">
    <button className="rounded-xl border p-4" name="level" value="newbie">I am new to exporting</button>
    <button className="rounded-xl border p-4" name="level" value="trader">I already export</button>
  </form>;
}
