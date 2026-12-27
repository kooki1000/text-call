const list = new Intl.ListFormat("en-GB");

/** "Koki, Sam and Mia". */
export const joinNames = (people: { name: string }[]) => list.format(people.map((person) => person.name));
