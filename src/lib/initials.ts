const firstLetter = (text: string): string => Array.from(text)[0]?.toUpperCase() ?? ''

/** Up to two uppercase initials from a name (first and last word), else the first letter of the email, else `?`. */
export function initialsOf(name: string, email: string): string {
  const words = name.split(/\s+/).filter((word) => word.length > 0)
  if (words.length > 0) {
    const first = firstLetter(words[0])
    return words.length === 1 ? first : first + firstLetter(words[words.length - 1])
  }
  return firstLetter(email.trim()) || '?'
}
