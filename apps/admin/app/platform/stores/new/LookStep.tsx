import { storeLook, storeLooks, storeType, say } from "@shoppilot/shared";
import { ColourPairs } from "../../../website-builder/look/ColourPairs";
import { LookCard } from "../../../website-builder/look/LookCard";
import { Panel } from "../../../dashboard/Panel";
import type { Kit, Wish } from "./wish";

/** The look of the trade stands first. The others work as well. */
export function LookStep({ kit, wish, onChange }: { kit: Kit; wish: Wish; onChange: (dress: Pick<Wish, "look" | "primaryColor" | "secondaryColor">) => void }) {
  const looks = [storeLook(kit.look), ...storeLooks.filter(({ id }) => id !== kit.look)];
  const look = storeLook(wish.look);
  const dressOf = (id: string) => (id === kit.look ? { primaryColor: kit.primaryColor, secondaryColor: kit.secondaryColor } : { primaryColor: storeLook(id).pairs[0]!.primary, secondaryColor: storeLook(id).pairs[0]!.secondary });

  return (
    <div className="space-y-6">
      <div role="radiogroup" aria-label="Look" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        {looks.map((option) => (
          <LookCard
            key={option.id}
            look={option}
            dress={{ storeLook: option.id, ...(option.id === wish.look ? wish : dressOf(option.id)) }}
            storeName={wish.name.trim() || "Your shop"}
            photos={kit.products}
            isChosen={option.id === wish.look}
            isWorn={false}
            tag={option.id === kit.look ? `Made for ${storeType(kit.type).name.toLowerCase()}` : ""}
            onChoose={() => option.id !== wish.look && onChange({ look: option.id, ...dressOf(option.id) })}
          />
        ))}
      </div>
      <Panel title={say("Colours")} hint="The first is for buttons, the second for labels such as “New” and “Sale”. The owner can change them at any time.">
        <div className="p-4 sm:p-5">
          <ColourPairs look={look} dress={wish} onChoose={(colours) => onChange({ look: wish.look, ...colours })} />
        </div>
      </Panel>
    </div>
  );
}
