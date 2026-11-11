import { UserAvatar } from "@/components/auth/user-avatar";

/**
 * Names with an initials avatar each, so a team reads as people rather than
 * a comma list. The avatars are decoration; the names carry the meaning.
 * A name wraps only when it can't fit on a line of its own.
 */
export function PeopleList({ names }: { names: readonly string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2">
      {names.map((name) => (
        <li key={name} className="flex items-center gap-2">
          <span aria-hidden className="shrink-0">
            <UserAvatar name={name} className="size-6" />
          </span>
          <span>{name}</span>
        </li>
      ))}
    </ul>
  );
}
