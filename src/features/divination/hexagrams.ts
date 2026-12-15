import { isYangLine, type CoinThrow } from "@/features/divination/cast"

const trigramNames = {
  7: "乾",
  3: "兑",
  5: "离",
  1: "震",
  6: "巽",
  2: "坎",
  4: "艮",
  0: "坤",
} as const

const naturalImages = {
  7: "天",
  3: "泽",
  5: "火",
  1: "雷",
  6: "风",
  2: "水",
  4: "山",
  0: "地",
} as const

type TrigramId = keyof typeof trigramNames

interface HexagramEntry {
  name: string
  statement: string
}

const hexagrams: Record<string, HexagramEntry> = {
  "7-7": { name: "乾", statement: "元亨利贞。" },
  "0-0": { name: "坤", statement: "元亨，利牝马之贞。君子有攸往，先迷后得主，利。西南得朋，东北丧朋。安贞吉。" },
  "2-1": { name: "屯", statement: "元亨利贞。勿用有攸往，利建侯。" },
  "4-2": { name: "蒙", statement: "亨。匪我求童蒙，童蒙求我。初筮告，再三渎，渎则不告。利贞。" },
  "2-7": { name: "需", statement: "有孚，光亨，贞吉。利涉大川。" },
  "7-2": { name: "讼", statement: "有孚，窒惕，中吉，终凶。利见大人，不利涉大川。" },
  "0-2": { name: "师", statement: "贞，丈人吉，无咎。" },
  "2-0": { name: "比", statement: "吉。原筮，元永贞，无咎。不宁方来，后夫凶。" },
  "6-7": { name: "小畜", statement: "亨。密云不雨，自我西郊。" },
  "7-3": { name: "履", statement: "履虎尾，不咥人，亨。" },
  "0-7": { name: "泰", statement: "小往大来，吉亨。" },
  "7-0": { name: "否", statement: "否之匪人，不利君子贞，大往小来。" },
  "7-5": { name: "同人", statement: "同人于野，亨。利涉大川，利君子贞。" },
  "5-7": { name: "大有", statement: "元亨。" },
  "0-4": { name: "谦", statement: "亨，君子有终。" },
  "1-0": { name: "豫", statement: "利建侯行师。" },
  "3-1": { name: "随", statement: "元亨利贞，无咎。" },
  "4-6": { name: "蛊", statement: "元亨，利涉大川。先甲三日，后甲三日。" },
  "0-3": { name: "临", statement: "元亨利贞。至于八月有凶。" },
  "6-0": { name: "观", statement: "盥而不荐，有孚颙若。" },
  "5-1": { name: "噬嗑", statement: "亨。利用狱。" },
  "4-5": { name: "贲", statement: "亨。小利有攸往。" },
  "4-0": { name: "剥", statement: "不利有攸往。" },
  "0-1": { name: "复", statement: "亨。出入无疾，朋来无咎。反复其道，七日来复，利有攸往。" },
  "7-1": { name: "无妄", statement: "元亨利贞。其匪正有眚，不利有攸往。" },
  "4-7": { name: "大畜", statement: "利贞，不家食吉，利涉大川。" },
  "4-1": { name: "颐", statement: "贞吉。观颐，自求口实。" },
  "3-6": { name: "大过", statement: "栋桡，利有攸往，亨。" },
  "2-2": { name: "坎", statement: "习坎，有孚，维心亨，行有尚。" },
  "5-5": { name: "离", statement: "利贞，亨。畜牝牛，吉。" },
  "3-4": { name: "咸", statement: "亨，利贞，取女吉。" },
  "1-6": { name: "恒", statement: "亨，无咎，利贞，利有攸往。" },
  "7-4": { name: "遁", statement: "亨，小利贞。" },
  "1-7": { name: "大壮", statement: "利贞。" },
  "5-0": { name: "晋", statement: "康侯用锡马蕃庶，昼日三接。" },
  "0-5": { name: "明夷", statement: "利艰贞。" },
  "6-5": { name: "家人", statement: "利女贞。" },
  "5-3": { name: "睽", statement: "小事吉。" },
  "2-4": { name: "蹇", statement: "利西南，不利东北。利见大人，贞吉。" },
  "1-2": { name: "解", statement: "利西南，无所往，其来复吉。有攸往，夙吉。" },
  "4-3": { name: "损", statement: "有孚，元吉，无咎，可贞，利有攸往。曷之用，二簋可用享。" },
  "6-1": { name: "益", statement: "利有攸往，利涉大川。" },
  "3-7": { name: "夬", statement: "扬于王庭，孚号有厉。告自邑，不利即戎，利有攸往。" },
  "7-6": { name: "姤", statement: "女壮，勿用取女。" },
  "3-0": { name: "萃", statement: "亨。王假有庙，利见大人，亨，利贞。用大牲吉，利有攸往。" },
  "0-6": { name: "升", statement: "元亨，用见大人，勿恤，南征吉。" },
  "3-2": { name: "困", statement: "亨，贞，大人吉，无咎，有言不信。" },
  "2-6": { name: "井", statement: "改邑不改井，无丧无得，往来井井。汔至，亦未繘井，羸其瓶，凶。" },
  "3-5": { name: "革", statement: "己日乃孚，元亨利贞，悔亡。" },
  "5-6": { name: "鼎", statement: "元吉，亨。" },
  "1-1": { name: "震", statement: "亨。震来虩虩，笑言哑哑。震惊百里，不丧匕鬯。" },
  "4-4": { name: "艮", statement: "艮其背，不获其身，行其庭，不见其人，无咎。" },
  "6-4": { name: "渐", statement: "女归吉，利贞。" },
  "1-3": { name: "归妹", statement: "征凶，无攸利。" },
  "1-5": { name: "丰", statement: "亨，王假之，勿忧，宜日中。" },
  "5-4": { name: "旅", statement: "小亨，旅贞吉。" },
  "6-6": { name: "巽", statement: "小亨，利有攸往，利见大人。" },
  "3-3": { name: "兑", statement: "亨，利贞。" },
  "6-2": { name: "涣", statement: "亨。王假有庙，利涉大川，利贞。" },
  "2-3": { name: "节", statement: "亨。苦节不可贞。" },
  "6-3": { name: "中孚", statement: "豚鱼吉，利涉大川，利贞。" },
  "1-4": { name: "小过", statement: "亨，利贞，可小事，不可大事。飞鸟遗之音，不宜上宜下，大吉。" },
  "2-5": { name: "既济", statement: "亨小，利贞，初吉终乱。" },
  "5-2": { name: "未济", statement: "亨。小狐汔济，濡其尾，无攸利。" },
}

function trigramId(lines: CoinThrow[], start: number): TrigramId {
  const value = [0, 1, 2].reduce((total, offset) => {
    const line = lines[start + offset]
    return total + (line && isYangLine(line.sum) ? 2 ** offset : 0)
  }, 0)

  return value as TrigramId
}

export function readHexagram(lines: CoinThrow[]) {
  const lower = trigramId(lines, 0)
  const upper = trigramId(lines, 3)
  const entry = hexagrams[`${upper}-${lower}`]

  if (!entry) {
    return null
  }

  const upperImage = naturalImages[upper]
  const lowerImage = naturalImages[lower]

  return {
    name: entry.name,
    fullName: `${upperImage}${lowerImage}${entry.name}`,
    upper: trigramNames[upper],
    lower: trigramNames[lower],
    upperImage,
    lowerImage,
    statement: entry.statement,
  }
}

function trigramBits(id: TrigramId) {
  return [0, 1, 2].map((offset) => ((id >> offset) & 1) === 1)
}

const trigramGuideOrder = [7, 0, 1, 4, 5, 2, 3, 6] as const satisfies readonly TrigramId[]

export function listTrigrams() {
  return trigramGuideOrder.map((id) => ({
    id,
    name: trigramNames[id],
    image: naturalImages[id],
    lines: trigramBits(id),
  }))
}

export function listHexagrams() {
  return Object.entries(hexagrams).map(([key, entry], index) => {
    const [upper, lower] = key.split("-").map(Number) as [TrigramId, TrigramId]

    return {
      index: index + 1,
      name: entry.name,
      fullName: `${naturalImages[upper]}${naturalImages[lower]}${entry.name}`,
      upper: trigramNames[upper],
      lower: trigramNames[lower],
      upperImage: naturalImages[upper],
      lowerImage: naturalImages[lower],
      lines: [...trigramBits(lower), ...trigramBits(upper)],
    }
  })
}
