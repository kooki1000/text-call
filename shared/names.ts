/** "Koki, Sam and Mia". */
export function joinNames(people: { name: string }[]) {
  const names = people.map((person) => person.name);
  // Written out, since a phone's JavaScript engine has no Intl.ListFormat.
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
