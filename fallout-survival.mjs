const FLAG_SCOPE = "fallout-survival"

Hooks.once("init", async () => {
  console.log("Début de l'initialisation du module Fallout Survival")

  console.log("Fin de l'initialisation du module Fallout Survival")
})

Hooks.on("renderFalloutItemSheet", async (application, html, context, options) => {

  if (application?.item?.type && application.item.type !== "consumable") {
    return
  }

  const root = html instanceof HTMLElement ? html : html?.[0]
  if (!root) return

  if (
    root.querySelector('input[name="system.alimentation"]') ||
    root.querySelector('input[name="system.hydratation"]') ||
    root.querySelector('input[name="system.stress"]') ||
    root.querySelector('input[name="system.irradiation"]') ||
    root.querySelector('input[name="system.empoisonnement"]')
  ) {
    return
  }

  const consumableGroupInput = root.querySelector('input[name="system.consumableGroup"]')
  const consumableGroupRow = consumableGroupInput?.closest(".resource-row")
  if (!consumableGroupRow) return

  const createRow = (fieldName, labelText, value) => {
    const row = document.createElement("div")
    row.className = "flexrow resource-row"
    row.innerHTML = `
      <label class="field-label" for="${fieldName}">${labelText}</label>
      <input name="${fieldName}" type="number" value="${value}">
    `.trim()
    return row
  }

  const fields = [
    { name: "alimentation", label: "Alimentation" },
    { name: "hydratation", label: "Hydratation" },
    { name: "stress", label: "Stress" },
    { name: "irradiation", label: "Irradiation" },
    { name: "empoisonnement", label: "Empoisonnement" }
  ]

  let insertAfter = consumableGroupRow
  for (const field of fields) {
    let flagValue = application.item.getFlag(FLAG_SCOPE, field.name)
    if (flagValue === null || flagValue === undefined) {
      flagValue = 0
      await application.item.setFlag(FLAG_SCOPE, field.name, 0)
    }
    const row = createRow(field.name, field.label, flagValue)
    insertAfter.insertAdjacentElement("afterend", row)
    insertAfter = row
  }

  for (const field of fields) {
    const input = root.querySelector(`input[name="${field.name}"]`)
    if (input) {
      input.addEventListener("input", async (event) => {
        const rawValue = event.target.value
        const numValue = rawValue === "" ? 0 : Number(rawValue)
        const finalValue = isNaN(numValue) ? 0 : numValue
        await application.item.setFlag(FLAG_SCOPE, field.name, finalValue)
      })
    }
  }
})

/**
 * Fonction utilitaire qui parcourt tous les acteurs de type character et leurs objets
 * Pour les consommables, augmente la valeur d'empoisonnement de 1
 */
const incrementPoisoningForAllConsumables = async () => {
  for (const actor of game.actors) {
    if (actor.type !== "character") continue
    
    for (const item of actor.items) {
      if (item.type === "consumable") {
        const currentValue = item.getFlag(FLAG_SCOPE, "empoisonnement") ?? 0
        await item.setFlag(FLAG_SCOPE, "empoisonnement", currentValue + 1)
      }
    }
  }
}

/**
 * Gère le changement de jour du calendrier
 */
const handleDayChange = async (data) => {
  await incrementPoisoningForAllConsumables()
}

Hooks.on('calendaria.dayChange', handleDayChange);