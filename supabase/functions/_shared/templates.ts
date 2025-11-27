export function renderTemplate(template: string, variables: Record<string, string>) {
  let html = template;
  for (const key in variables) {
    const regex = new RegExp(`{{${key}}}`, "g");
    html = html.replace(regex, variables[key]);
  }
  return html;
}