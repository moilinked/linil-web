import Link from "next/link"

import { listHexagrams, listTrigrams } from "@/features/divination/hexagrams"

const trigramNotes = {
  7: { verse: "乾三连", virtue: "健", family: "父", plain: "三画都连着，没有缺口。" },
  0: { verse: "坤六断", virtue: "顺", family: "母", plain: "三画都断开。" },
  1: { verse: "震仰盂", virtue: "动", family: "长男", plain: "只有最下面一画是连着的，像开口向上的盂。" },
  4: { verse: "艮覆碗", virtue: "止", family: "少男", plain: "只有最上面一画是连着的，像扣着的碗。" },
  5: { verse: "离中虚", virtue: "丽", family: "中女", plain: "中间一画是空的。", gloss: "丽是附丽，意思是靠着。" },
  2: { verse: "坎中满", virtue: "陷", family: "中男", plain: "只有中间一画是连着的。" },
  3: { verse: "兑上缺", virtue: "说", family: "少女", plain: "最上面一画断开。", gloss: "说读作悦，意思是喜悦。" },
  6: { verse: "巽下断", virtue: "入", family: "长女", plain: "最下面一画断开。" },
} as const

const sections = [
  { href: "#coins", label: "铜钱的八种排列" },
  { href: "#lines", label: "一爻是什么" },
  { href: "#trigrams", label: "八卦" },
  { href: "#verse", label: "速记口诀" },
  { href: "#split", label: "上下卦怎么切" },
  { href: "#square", label: "八八卦图" },
  { href: "#catalog", label: "六十四卦" },
]

export function MethodGuide() {
  const trigrams = listTrigrams()
  const hexagrams = listHexagrams()
  const lowerCanonEnd = hexagrams.findIndex((item) => item.name === "咸")
  const upperCanon = hexagrams.slice(0, lowerCanonEnd)
  const lowerCanon = hexagrams.slice(lowerCanonEnd)

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <header className="max-w-prose">
        <p className="text-sm font-medium text-muted-foreground">起卦说明</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance">铜钱怎么画成一卦</h1>
        <p className="mt-4 text-base leading-loose text-pretty text-muted-foreground">
          本页只讲这个网站怎么从三枚铜钱画出卦，以及卦是由哪些部分拼成的。本功能仅供娱乐，不构成专业意见，亦不作预言，不作为重大事项的决策依据。一切以自身情况为准。
        </p>
        <p className="mt-4 text-sm leading-7">
          <Link
            href="/divination"
            className="text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            返回起卦
          </Link>
        </p>
      </header>

      <nav aria-label="目录" className="mt-8 max-w-prose">
        <ol className="flex flex-col gap-2 text-sm leading-7">
          {sections.map((section) => (
            <li key={section.href}>
              <a
                href={section.href}
                className="text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {section.label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <article className="mt-12 max-w-prose text-base leading-loose text-pretty">
        <section id="coins" className="scroll-mt-24">
          <h2 className="text-xl font-semibold tracking-tight text-balance">先看三枚铜钱</h2>
          <p className="mt-4">
            一次只掷三枚钱，掷六次，得到六爻。本站约定：有字的一面计 3，背面计 2。三枚相加，只会得到 6、7、8、9。
          </p>
          <p className="mt-4">
            三枚钱各自正反，而且互不影响，所以一共有八种同样常见的结果。看的是「有几枚字」，不是哪一枚在左边。一字两背有三种摆法，点数都是
            7；两字一背也有三种摆法，点数都是 8。
          </p>
          <ul className="mt-6 flex flex-col gap-4">
            <CoinResult
              faces={["背", "背", "背"]}
              sum="6"
              name="老阴"
              changing="阴爻，这一爻要变"
              count="八种里有 1 种"
            />
            <CoinResult faces={["字", "背", "背"]} sum="7" name="少阳" changing="阳爻，不变" count="八种里有 3 种" />
            <CoinResult faces={["字", "字", "背"]} sum="8" name="少阴" changing="阴爻，不变" count="八种里有 3 种" />
            <CoinResult
              faces={["字", "字", "字"]}
              sum="9"
              name="老阳"
              changing="阳爻，这一爻要变"
              count="八种里有 1 种"
            />
          </ul>
          <p className="mt-6">
            所以少阳、少阴各约占八次里的三次，老阳、老阴各约占八次里的一次。变爻不会每一次都有，但六次里出现至少一次变爻，也很常见。
          </p>
          <p className="mt-4">
            这四个数来自用铜钱代替蓍草的简便算法。朱熹《易学启蒙》记录了这种代替，掷出的仍是六、七、八、九。蓍草原法里这四种结果的比例和铜钱不一样。本站只用铜钱，不把蓍草的比例算进来。
          </p>
        </section>

        <section id="lines" className="mt-14 scroll-mt-24">
          <h2 className="text-xl font-semibold tracking-tight text-balance">一爻只分阴阳，变不变是另一件事</h2>
          <p className="mt-4">
            画在卦上的时候，7 和 9 都画成一条不断的阳爻，6 和 8 都画成中间断开的阴爻。9 和 6
            叫「老」，画完之后还要变：老阳变成阴，老阴变成阳。7 和 8 叫「少」，画成什么就保持什么。
          </p>
          <p className="mt-4">
            《系辞》说：「爻者，言乎变者也。」爻题里的九、六，取的就是老阳、老阴这两个数。所以阳爻叫九，阴爻叫六，不管它这一次是老还是少。初爻是阳，就称初九；初爻是阴，就称初六。
          </p>
          <p className="mt-4">六爻的位置从下往上数，依次是初爻、二爻、三爻、四爻、五爻、上爻。第一掷写在最下面。</p>
          <p className="mt-4">
            《说卦》说：「兼三才而两之，故六。」三才是天、地、人。一个三画卦已经含这三层，两个三画卦叠起来，就是六爻。
          </p>
        </section>

        <section id="trigrams" className="mt-14 scroll-mt-24">
          <h2 className="text-xl font-semibold tracking-tight text-balance">三爻叠成一经卦</h2>
          <p className="mt-4">
            连续的三爻叫经卦，也就是八卦。自下往上读。《系辞》说：「是故易有太极，是生两仪，两仪生四象，四象生八卦。」两仪是阴阳。四象，后来的读法配成老阳、少阴、少阳、老阴。八卦是三个爻位上的阴阳组合，一共八种。
          </p>
          <p className="mt-4">
            《说卦》给每一卦一个德性：「乾，健也。坤，顺也。震，动也。巽，入也。坎，陷也。离，丽也。艮，止也。兑，说也。」又按家庭排行：「乾，天也，故称乎父。坤，地也，故称乎母。震一索而得男，故谓之长男。巽一索而得女，故谓之长女。坎再索而得男，故谓之中男。离再索而得女，故谓之中女。艮三索而得男，故谓之少男。兑三索而得女，故谓之少女。」
          </p>
          <p className="mt-4">
            本站给八卦配的自然象是天、泽、火、雷、风、水、山、地。乾为天、坤为地、震为雷、坎为水、离为火、艮为山、兑为泽，都是《说卦》里各卦详列的第一象。巽在《说卦》里既是木，也是风；本站取风。
          </p>
          <ul className="mt-6 flex flex-col gap-5">
            {trigrams.map((trigram) => {
              const note = trigramNotes[trigram.id]
              return (
                <li key={trigram.id} className="flex items-start gap-4">
                  <YaoStack lines={trigram.lines} label={`${trigram.name}卦`} />
                  <div>
                    <p className="font-medium">
                      {note.verse} · {trigram.name} · {trigram.image}
                    </p>
                    <p className="text-muted-foreground">
                      {note.plain}德性是{note.virtue}，排行是{note.family}。{"gloss" in note ? note.gloss : null}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <section id="verse" className="mt-14 scroll-mt-24">
          <h2 className="text-xl font-semibold tracking-tight text-balance">八卦取象歌</h2>
          <p className="mt-4">朱熹《周易本义》卷首录有〈八卦取象歌〉。它不解释吉凶，只帮人记住哪一画是断的：</p>
          <blockquote className="mt-4 border-s-2 border-border ps-4 text-pretty">
            <p>乾三连，坤六断。</p>
            <p>震仰盂，艮覆碗。</p>
            <p>离中虚，坎中满。</p>
            <p>兑上缺，巽下断。</p>
          </blockquote>
          <p className="mt-4">
            用法是看缺口在哪。三连、六断最好认。仰盂是底下一画连着，覆碗是顶上一画连着。中虚、中满看中间。上缺是顶上断开，下断是底下断开。记住这八句，三爻一组就能叫出卦名。
          </p>
        </section>

        <section id="split" className="mt-14 scroll-mt-24">
          <h2 className="text-xl font-semibold tracking-tight text-balance">六爻从中间切开</h2>
          <p className="mt-4">
            六爻叫别卦，是两个经卦叠成的。下面三爻是下卦，也叫内卦；上面三爻是上卦，也叫外卦。春秋占筮常把内卦称为贞，外卦称为悔。本站不另做一套贞悔断法，只用这组名字说明上下在哪里。
          </p>
          <p className="mt-4">
            全称的念法是：上卦的自然象，加下卦的自然象，再加《周易》里的卦名。例如上卦坤、下卦乾，写成地天泰。经文本身只称「泰」。地天这两个字是后来为了标明上下卦加上的。
          </p>
          <p className="mt-4">用本站核对用的一卦走一遍。六次从初爻到上爻是：</p>
          <ol className="mt-4 list-decimal ps-6">
            <li>三背，2 + 2 + 2 = 6，老阴。画阴，要变。</li>
            <li>一字两背，合计 7，少阳。画阳，不变。</li>
            <li>两字一背，合计 8，少阴。画阴，不变。</li>
            <li>三字，3 + 3 + 3 = 9，老阳。画阳，要变。</li>
            <li>一字两背，7，少阳。画阳，不变。</li>
            <li>两字一背，8，少阴。画阴，不变。</li>
          </ol>
          <div className="mt-6 flex items-end gap-8">
            <figure className="flex flex-col items-center gap-2">
              <YaoStack
                lines={[false, true, false, true, true, false]}
                label="泽水困，初爻在下，上下卦之间留有空隙"
                divided
              />
              <figcaption className="text-sm text-muted-foreground">本卦 · 泽水困</figcaption>
            </figure>
            <figure className="flex flex-col items-center gap-2">
              <YaoStack
                lines={[true, true, false, false, true, false]}
                label="水泽节，初爻在下，上下卦之间留有空隙"
                divided
              />
              <figcaption className="text-sm text-muted-foreground">之卦 · 水泽节</figcaption>
            </figure>
          </div>
          <p className="mt-6">
            下三爻自下而上是阴、阳、阴。中间满，是坎，自然象是水。上三爻自下而上是阳、阳、阴。上面缺一画，是兑，自然象是泽。上泽下水，卦名是困，所以全称是泽水困。
          </p>
          <p className="mt-4">
            变的只有初爻和四爻。初爻老阴变成阳，四爻老阳变成阴，其余四爻不动。新的下卦是兑，新的上卦是坎，全称变成水泽节。没有
            6 和 9 的卦，不画之卦。
          </p>
          <p className="mt-4">
            卦辞、爻辞用《周易》通行本，在起卦完成之后按本卦展示。静卦只列出本卦卦辞。有变爻时，并列本卦卦辞、每一条变爻的爻辞和之卦卦辞。本页不逐卦抄这些原文。互卦、体用和五行生克，本站不采用。
          </p>
        </section>
      </article>

      <HexagramSquare hexagrams={hexagrams} trigrams={trigrams} />

      <section id="catalog" className="mt-14 scroll-mt-24">
        <div className="max-w-prose">
          <h2 className="text-xl font-semibold tracking-tight text-balance">六十四卦各自由哪两卦叠成</h2>
          <p className="mt-4 text-base leading-loose text-pretty">
            《周易》经文分上下经。上经三十卦，从乾到离；下经三十四卦，从咸到未济。下面按这个次序，列出上卦、下卦和全称。爻画仍是初爻在下。
          </p>
        </div>
        <HexagramGroup title="上经" items={upperCanon} />
        <HexagramGroup title="下经" items={lowerCanon} />
      </section>
    </div>
  )
}

function CoinResult({
  faces,
  sum,
  name,
  changing,
  count,
}: {
  faces: Array<"字" | "背">
  sum: string
  name: string
  changing: string
  count: string
}) {
  return (
    <li className="flex flex-col gap-2 border-b border-border pb-4">
      <span className="flex gap-2">
        {faces.map((face, index) => (
          <span
            key={`${face}-${index}`}
            className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-full border border-border px-1 text-sm"
          >
            {face}
          </span>
        ))}
      </span>
      <p>
        <span className="font-medium">
          {sum} · {name}
        </span>
        <span className="text-muted-foreground">
          {" "}
          · {changing} · {count}
        </span>
      </p>
    </li>
  )
}

const squareOrder = ["乾", "兑", "离", "震", "巽", "坎", "艮", "坤"] as const

function HexagramSquare({
  hexagrams,
  trigrams,
}: {
  hexagrams: ReturnType<typeof listHexagrams>
  trigrams: ReturnType<typeof listTrigrams>
}) {
  const byName = new Map(trigrams.map((item) => [item.name, item]))
  const byPair = new Map(hexagrams.map((item) => [`${item.upper}-${item.lower}`, item]))

  return (
    <section id="square" className="mt-14 scroll-mt-24">
      <div className="max-w-prose">
        <h2 id="square-heading" className="text-xl font-semibold tracking-tight text-balance">
          八八成六十四卦
        </h2>
        <p className="mt-4 text-base leading-loose text-pretty">
          每一卦都是一个上卦加一个下卦，所以八卦对八卦，正好六十四格。横行是同一个上卦，竖行是同一个下卦。次序按爻画生成的先天序：乾、兑、离、震、巽、坎、艮、坤。最底下那一画，前四卦是阳，后四卦是阴。朱熹《周易本义》卷首〈伏羲八卦次序〉就是这八个。
        </p>
        <p className="mt-4 text-base leading-loose text-pretty">
          左上角上下都是乾。右上是上乾下坤，否。左下是上坤下乾，泰。右下角上下都是坤。每一格画出对应的六爻，初爻在下，卦名写在图下。对角线上加粗的八个，是上下卦相同的卦。窄屏时在图内滑动，行列名称会留在边上。
        </p>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="square-heading"
        className="mt-6 w-full overflow-x-auto overscroll-contain rounded-md border border-border focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <table className="w-full min-w-96 border-separate border-spacing-0 text-sm">
          <caption className="sr-only">上卦为行，下卦为列。格内是六爻卦象和卦名，初爻在下。</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky top-0 left-0 z-20 border-r border-b border-border bg-background px-1 py-1 text-center text-xs font-medium whitespace-nowrap text-muted-foreground"
              >
                上 \ 下
              </th>
              {squareOrder.map((name) => {
                const trigram = byName.get(name)
                return (
                  <th
                    key={name}
                    scope="col"
                    aria-label={trigram ? `下卦${name}，${trigram.image}` : `下卦${name}`}
                    className="sticky top-0 z-10 border-b border-border bg-background px-1 py-1 text-center font-medium whitespace-nowrap"
                  >
                    <span aria-hidden="true" className="flex flex-col items-center gap-0.5">
                      {trigram ? <YaoStack lines={trigram.lines} label="" decorative compact /> : null}
                      {name}
                    </span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {squareOrder.map((upper) => {
              const trigram = byName.get(upper)
              return (
                <tr key={upper}>
                  <th
                    scope="row"
                    aria-label={trigram ? `上卦${upper}，${trigram.image}` : `上卦${upper}`}
                    className="sticky left-0 z-10 border-r border-b border-border bg-background px-1 py-1 text-center font-medium whitespace-nowrap"
                  >
                    <span aria-hidden="true" className="flex items-center gap-1">
                      {trigram ? <YaoStack lines={trigram.lines} label="" decorative compact /> : null}
                      {upper}
                    </span>
                  </th>
                  {squareOrder.map((lower) => {
                    const item = byPair.get(`${upper}-${lower}`)
                    return (
                      <td
                        key={lower}
                        className="border-b border-border px-1 py-1 text-center align-bottom"
                        title={item?.fullName}
                      >
                        <span className="flex flex-col items-center gap-0.5">
                          {item ? <YaoStack lines={item.lines} label={item.fullName} decorative tight divided /> : null}
                          <span className={`leading-5 ${upper === lower ? "font-semibold" : ""}`}>{item?.name}</span>
                        </span>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function YaoStack({
  lines,
  label,
  divided = false,
  decorative = false,
  compact = false,
  tight = false,
}: {
  lines: boolean[]
  label: string
  divided?: boolean
  decorative?: boolean
  compact?: boolean
  tight?: boolean
}) {
  const width = compact ? "w-5" : "w-8"
  const segment = compact ? "w-2" : "w-3"

  return (
    <span
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : label}
      className={`inline-flex shrink-0 flex-col-reverse ${tight ? "gap-0.5" : "gap-1"} ${tight ? "" : "py-1"}`}
    >
      {lines.map((yang, index) => (
        <span key={index} className={divided && index === 3 ? (tight ? "mb-1" : "mb-2") : undefined}>
          {yang ? (
            <span className={`block h-1 ${width} rounded-full bg-foreground`} />
          ) : (
            <span className={`flex ${width} justify-between`}>
              <span className={`h-1 ${segment} rounded-full bg-foreground`} />
              <span className={`h-1 ${segment} rounded-full bg-foreground`} />
            </span>
          )}
        </span>
      ))}
    </span>
  )
}

function HexagramGroup({ title, items }: { title: string; items: ReturnType<typeof listHexagrams> }) {
  return (
    <section className="mt-8">
      <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
      <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.fullName} className="flex items-center gap-3 border-b border-border py-3">
            <YaoStack lines={item.lines} label={item.fullName} />
            <div className="min-w-0">
              <p className="font-medium">{item.fullName}</p>
              <p className="text-sm leading-6 text-muted-foreground">
                上{item.upper}（{item.upperImage}） · 下{item.lower}（{item.lowerImage}）
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
