import { useEffect, useRef, useState } from 'react'
import {
  MathConcept,
  ConceptDependency,
  Application,
  ConceptApplication,
} from '../data/math-concepts'
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'

interface NodePosition {
  id: string
  x: number
  y: number
  type: 'concept' | 'application'
}

interface ConceptGraphProps {
  concepts: MathConcept[]
  dependencies: ConceptDependency[]
  applications?: Application[]
  conceptApplications?: ConceptApplication[]
  width?: number
  height?: number
}

export function ConceptGraph({
  concepts,
  dependencies,
  applications = [],
  conceptApplications = [],
  width = 1200,
  height = 800,
}: ConceptGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [nodePositions, setNodePositions] = useState<NodePosition[]>([])
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  
  // パンとズームの状態
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  
  // タッチイベント用の状態
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null)
  const [lastTouch, setLastTouch] = useState<{ x: number; y: number } | null>(null)

  // 階層レイアウトでノードを配置
  useEffect(() => {
    const positions: NodePosition[] = []
    const levelGroups: Record<number, MathConcept[]> = {}

    // レベルごとにグループ化
    concepts.forEach((concept) => {
      if (!levelGroups[concept.level]) {
        levelGroups[concept.level] = []
      }
      levelGroups[concept.level].push(concept)
    })

    const levels = Object.keys(levelGroups)
      .map(Number)
      .sort((a, b) => a - b)

    const padding = 100
    const mathAreaWidth = width * 0.6 // 数学概念エリアの幅
    const levelHeight = (height - 2 * padding) / Math.max(levels.length - 1, 1)

    // 数学概念の配置（左側）
    levels.forEach((level, levelIndex) => {
      const conceptsInLevel = levelGroups[level]
      const levelY = padding + levelIndex * levelHeight
      const nodeWidth = (mathAreaWidth - 2 * padding) / Math.max(conceptsInLevel.length, 1)

      conceptsInLevel.forEach((concept, index) => {
        positions.push({
          id: concept.id,
          x: padding + index * nodeWidth + nodeWidth / 2,
          y: levelY,
          type: 'concept',
        })
      })
    })

    // 応用分野の配置（右側）
    if (applications.length > 0) {
      const appAreaStartX = mathAreaWidth + 100
      const appAreaWidth = width - appAreaStartX - padding
      const appSpacing = (height - 2 * padding) / Math.max(applications.length, 1)

      applications.forEach((app, index) => {
        positions.push({
          id: app.id,
          x: appAreaStartX + appAreaWidth / 2,
          y: padding + index * appSpacing + appSpacing / 2,
          type: 'application',
        })
      })
    }

    setNodePositions(positions)
  }, [concepts, applications, width, height])

  // ノードの位置を取得
  const getNodePosition = (id: string) => {
    return nodePositions.find((pos) => pos.id === id)
  }

  // 依存関係を取得（指定された概念に必要な前提知識）
  const getDependencies = (conceptId: string): string[] => {
    return dependencies
      .filter((dep) => dep.from === conceptId)
      .map((dep) => dep.to)
  }

  // 依存関係を取得（指定された概念を前提とする概念）
  const getDependents = (conceptId: string): string[] => {
    return dependencies
      .filter((dep) => dep.to === conceptId)
      .map((dep) => dep.from)
  }

  // 応用分野への関係を取得（指定された概念が活用される応用分野）
  const getApplications = (conceptId: string): ConceptApplication[] => {
    return conceptApplications.filter((app) => app.from === conceptId)
  }

  // 応用分野に活用される数学概念を取得
  const getConceptsForApplication = (appId: string): ConceptApplication[] => {
    return conceptApplications.filter((app) => app.to === appId)
  }

  const handleNodeClick = (nodeId: string) => {
    setSelectedNode(selectedNode === nodeId ? null : nodeId)
  }

  // マウスダウン（ドラッグ開始）
  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    // ノードをクリックした場合はドラッグしない
    const target = e.target as SVGElement
    if (target.tagName === 'circle' || target.tagName === 'rect' || target.tagName === 'text') {
      return
    }
    setIsDragging(true)
    setDragStart({
      x: e.clientX - transform.x,
      y: e.clientY - transform.y,
    })
  }

  // マウスムーブ（ドラッグ中）
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!isDragging) return
    e.preventDefault()
    setTransform({
      ...transform,
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    })
  }

  // マウスアップ（ドラッグ終了）
  const handleMouseUp = () => {
    setIsDragging(false)
  }

  // マウスリーブ（ドラッグ終了）
  const handleMouseLeave = () => {
    setIsDragging(false)
  }

  // タッチスタート（ドラッグ開始）
  const handleTouchStart = (e: React.TouchEvent<SVGSVGElement>) => {
    const target = e.target as SVGElement
    // ノードをタッチした場合はドラッグしない
    if (target.tagName === 'circle' || target.tagName === 'rect' || target.tagName === 'text') {
      return
    }
    
    if (e.touches.length === 1) {
      const touch = e.touches[0]
      setTouchStart({ x: touch.clientX, y: touch.clientY })
      setLastTouch({ x: touch.clientX, y: touch.clientY })
      setDragStart({
        x: touch.clientX - transform.x,
        y: touch.clientY - transform.y,
      })
    }
  }

  // タッチムーブ（ドラッグ中）
  const handleTouchMove = (e: React.TouchEvent<SVGSVGElement>) => {
    if (e.touches.length === 1 && touchStart) {
      e.preventDefault()
      const touch = e.touches[0]
      
      // タッチ開始位置からの移動距離を計算
      const deltaX = touch.clientX - touchStart.x
      const deltaY = touch.clientY - touchStart.y
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY)
      
      // 5px以上移動した場合のみドラッグとみなす（クリックと区別）
      if (distance > 5) {
        setIsDragging(true)
        setTransform({
          ...transform,
          x: touch.clientX - dragStart.x,
          y: touch.clientY - dragStart.y,
        })
      }
      
      setLastTouch({ x: touch.clientX, y: touch.clientY })
    }
  }

  // タッチエンド（ドラッグ終了）
  const handleTouchEnd = () => {
    if (touchStart && lastTouch && !isDragging) {
      // ドラッグではなくタップだった場合
      const deltaX = lastTouch.x - touchStart.x
      const deltaY = lastTouch.y - touchStart.y
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY)
      
      if (distance < 5) {
        // タップとして処理（必要に応じて）
      }
    }
    
    setIsDragging(false)
    setTouchStart(null)
    setLastTouch(null)
  }

  // ホイールズーム
  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    const newScale = Math.max(0.1, Math.min(3, transform.scale * delta))
    
    // マウス位置を中心にズーム
    const rect = svgRef.current?.getBoundingClientRect()
    if (rect) {
      const mouseX = e.clientX - rect.left
      const mouseY = e.clientY - rect.top
      
      const scaleChange = newScale / transform.scale
      setTransform({
        x: mouseX - (mouseX - transform.x) * scaleChange,
        y: mouseY - (mouseY - transform.y) * scaleChange,
        scale: newScale,
      })
    }
  }

  // ズームイン
  const handleZoomIn = () => {
    const newScale = Math.min(3, transform.scale * 1.2)
    setTransform({ ...transform, scale: newScale })
  }

  // ズームアウト
  const handleZoomOut = () => {
    const newScale = Math.max(0.1, transform.scale / 1.2)
    setTransform({ ...transform, scale: newScale })
  }

  // リセット
  const handleReset = () => {
    setTransform({ x: 0, y: 0, scale: 1 })
  }

  return (
    <div className="w-full h-full relative bg-slate-900 rounded-lg overflow-hidden">
      {/* コントロールボタン */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <button
          onClick={handleZoomIn}
          className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg shadow-lg transition-colors"
          title="ズームイン"
        >
          <ZoomIn size={20} />
        </button>
        <button
          onClick={handleZoomOut}
          className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg shadow-lg transition-colors"
          title="ズームアウト"
        >
          <ZoomOut size={20} />
        </button>
        <button
          onClick={handleReset}
          className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg shadow-lg transition-colors"
          title="リセット"
        >
          <RotateCcw size={20} />
        </button>
      </div>

      {/* SVGコンテナ */}
      <div
        ref={containerRef}
        className="w-full h-full overflow-hidden"
        style={{ height: '800px' }}
      >
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          className={`${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onWheel={handleWheel}
          style={{ touchAction: 'none' }}
        >
          {/* グラフ全体をtransformで移動・拡大 */}
          <g
            transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}
          >
        {/* エッジ（依存関係）の描画 */}
        {dependencies.map((dep, index) => {
          const fromPos = getNodePosition(dep.from)
          const toPos = getNodePosition(dep.to)

          if (!fromPos || !toPos) return null

          const isHighlighted =
            selectedNode === dep.from || selectedNode === dep.to

          return (
            <line
              key={`edge-${index}`}
              x1={toPos.x}
              y1={toPos.y}
              x2={fromPos.x}
              y2={fromPos.y}
              stroke={isHighlighted ? '#06b6d4' : '#475569'}
              strokeWidth={isHighlighted ? 2 : 1}
              opacity={isHighlighted ? 1 : 0.4}
              markerEnd="url(#arrowhead)"
            />
          )
        })}

        {/* エッジ（数学概念から応用分野への関係）の描画 */}
        {conceptApplications.map((app, index) => {
          const fromPos = getNodePosition(app.from)
          const toPos = getNodePosition(app.to)

          if (!fromPos || !toPos) return null

          const isHighlighted =
            selectedNode === app.from || selectedNode === app.to

          return (
            <line
              key={`app-edge-${index}`}
              x1={fromPos.x}
              y1={fromPos.y}
              x2={toPos.x}
              y2={toPos.y}
              stroke={isHighlighted ? '#a855f7' : '#7c3aed'}
              strokeWidth={isHighlighted ? 3 : 2}
              opacity={isHighlighted ? 1 : 0.6}
              strokeDasharray="5,5"
              markerEnd="url(#arrowhead-app)"
            />
          )
        })}

        {/* 矢印マーカーの定義 */}
        <defs>
          <marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="10"
            refX="9"
            refY="3"
            orient="auto"
          >
            <polygon
              points="0 0, 10 3, 0 6"
              fill="#475569"
              className="dark:fill-slate-500"
            />
          </marker>
          <marker
            id="arrowhead-app"
            markerWidth="10"
            markerHeight="10"
            refX="9"
            refY="3"
            orient="auto"
          >
            <polygon
              points="0 0, 10 3, 0 6"
              fill="#7c3aed"
            />
          </marker>
        </defs>

        {/* 数学概念ノードの描画 */}
        {concepts.map((concept) => {
          const pos = getNodePosition(concept.id)
          if (!pos || pos.type !== 'concept') return null

          const isSelected = selectedNode === concept.id
          const deps = getDependencies(concept.id)
          const dependents = getDependents(concept.id)
          const apps = getApplications(concept.id)
          const isHighlighted =
            isSelected ||
            (selectedNode !== null &&
              (deps.includes(selectedNode) ||
                dependents.includes(selectedNode) ||
                apps.some((a) => a.to === selectedNode)))

          return (
            <g key={concept.id}>
              {/* ノードの円 */}
              <circle
                cx={pos.x}
                cy={pos.y}
                r={isSelected ? 35 : isHighlighted ? 30 : 25}
                fill={
                  isSelected
                    ? '#06b6d4'
                    : isHighlighted
                      ? '#0891b2'
                      : '#334155'
                }
                stroke={isSelected ? '#22d3ee' : '#64748b'}
                strokeWidth={isSelected ? 3 : 2}
                className="cursor-pointer transition-all"
                onClick={() => handleNodeClick(concept.id)}
              />
              {/* ノードのテキスト */}
              <text
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="white"
                fontSize={isSelected ? 14 : 12}
                fontWeight={isSelected ? 'bold' : 'normal'}
                className="cursor-pointer select-none pointer-events-none"
              >
                {concept.name}
              </text>
            </g>
          )
        })}

        {/* 応用分野ノードの描画 */}
        {applications.map((app) => {
          const pos = getNodePosition(app.id)
          if (!pos || pos.type !== 'application') return null

          const isSelected = selectedNode === app.id
          const relatedConcepts = getConceptsForApplication(app.id)
          const isHighlighted =
            isSelected ||
            (selectedNode !== null &&
              relatedConcepts.some((c) => c.from === selectedNode))

          return (
            <g key={app.id}>
              {/* ノードの矩形 */}
              <rect
                x={pos.x - 50}
                y={pos.y - 20}
                width={100}
                height={40}
                rx={8}
                fill={
                  isSelected
                    ? '#a855f7'
                    : isHighlighted
                      ? '#9333ea'
                      : '#581c87'
                }
                stroke={isSelected ? '#c084fc' : '#7c3aed'}
                strokeWidth={isSelected ? 3 : 2}
                className="cursor-pointer transition-all"
                onClick={() => handleNodeClick(app.id)}
              />
              {/* ノードのテキスト */}
              <text
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="white"
                fontSize={isSelected ? 13 : 11}
                fontWeight={isSelected ? 'bold' : 'normal'}
                className="cursor-pointer select-none pointer-events-none"
              >
                {app.name}
              </text>
            </g>
          )
        })}
          </g>
        </svg>
      </div>

      {/* 選択されたノードの詳細情報 */}
      {selectedNode && (
        <div className="mt-4 p-4 bg-slate-800 rounded-lg border border-cyan-500/50">
          {(() => {
            const concept = concepts.find((c) => c.id === selectedNode)
            const application = applications.find((a) => a.id === selectedNode)

            if (concept) {
              const deps = getDependencies(selectedNode)
              const dependents = getDependents(selectedNode)
              const apps = getApplications(selectedNode)

              return (
                <div>
                  <h3 className="text-xl font-bold text-white mb-2">
                    {concept.name}
                  </h3>
                  {concept.description && (
                    <p className="text-gray-300 mb-4">{concept.description}</p>
                  )}
                  {deps.length > 0 && (
                    <div className="mb-3">
                      <h4 className="text-sm font-semibold text-cyan-400 mb-2">
                        前提知識:
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {deps.map((depId) => {
                          const depConcept = concepts.find((c) => c.id === depId)
                          return (
                            <span
                              key={depId}
                              className="px-2 py-1 bg-slate-700 text-gray-300 rounded text-sm"
                            >
                              {depConcept?.name || depId}
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  )}
                  {dependents.length > 0 && (
                    <div className="mb-3">
                      <h4 className="text-sm font-semibold text-purple-400 mb-2">
                        この知識が必要な概念:
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {dependents.map((depId) => {
                          const depConcept = concepts.find((c) => c.id === depId)
                          return (
                            <span
                              key={depId}
                              className="px-2 py-1 bg-slate-700 text-gray-300 rounded text-sm"
                            >
                              {depConcept?.name || depId}
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  )}
                  {apps.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-purple-400 mb-2">
                        活用される分野:
                      </h4>
                      <div className="space-y-2">
                        {apps.map((app) => {
                          const appData = applications.find((a) => a.id === app.to)
                          return (
                            <div
                              key={app.to}
                              className="px-3 py-2 bg-purple-900/50 border border-purple-700 rounded text-sm"
                            >
                              <div className="font-semibold text-purple-300">
                                {appData?.name || app.to}
                              </div>
                              {app.description && (
                                <div className="text-gray-400 text-xs mt-1">
                                  {app.description}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )
            }

            if (application) {
              const relatedConcepts = getConceptsForApplication(selectedNode)

              return (
                <div>
                  <h3 className="text-xl font-bold text-white mb-2">
                    {application.name}
                  </h3>
                  {application.description && (
                    <p className="text-gray-300 mb-4">{application.description}</p>
                  )}
                  {relatedConcepts.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-purple-400 mb-2">
                        関連する数学概念:
                      </h4>
                      <div className="space-y-2">
                        {relatedConcepts.map((rel) => {
                          const relConcept = concepts.find((c) => c.id === rel.from)
                          return (
                            <div
                              key={rel.from}
                              className="px-3 py-2 bg-purple-900/50 border border-purple-700 rounded text-sm"
                            >
                              <div className="font-semibold text-purple-300">
                                {relConcept?.name || rel.from}
                              </div>
                              {rel.description && (
                                <div className="text-gray-400 text-xs mt-1">
                                  {rel.description}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )
            }

            return null
          })()}
        </div>
      )}
    </div>
  )
}
