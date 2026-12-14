/** Hands a file to the browser to download. */
export function saveFile(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement("a")
  link.href = url
  link.download = file.name
  link.click()
  // Some phones read the file well after the click.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
