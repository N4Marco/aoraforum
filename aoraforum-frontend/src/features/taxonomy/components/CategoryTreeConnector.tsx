import { View } from 'react-native'

export default function CategoryTreeConnector({
  depth,
  branches,
  isLast
}: {
  depth: number
  branches: boolean[]
  isLast: boolean
}) {
  if (!depth) return null
  const step = 18
  const left = (depth - 1) * step + 6

  return (
    <View pointerEvents='none' style={{ width: depth * step + 4 }}>
      {branches.map((continues, index) =>
        continues ? (
          <View
            key={index}
            style={{
              position: 'absolute',
              left: index * step + 6,
              top: 0,
              bottom: 0,
              width: 1,
              backgroundColor: '#555567'
            }}
          />
        ) : null
      )}
      {!isLast ? (
        <View
          style={{
            position: 'absolute',
            left,
            top: 0,
            bottom: 0,
            width: 1,
            backgroundColor: '#555567'
          }}
        />
      ) : null}
      <View
        style={{
          position: 'absolute',
          left,
          top: 0,
          width: step - 2,
          height: 26,
          borderLeftWidth: 1,
          borderBottomWidth: 1,
          borderColor: '#555567',
          borderBottomLeftRadius: 8
        }}
      />
    </View>
  )
}
