# CDN 확장 계획

지금 단계에서는 CDN을 구현하지 않습니다. 현재는 OME가 직접 LL-HLS를 제공하고, ONAIR 웹이 그 주소를 재생합니다.

## 1. 현재 구조

```text
OBS
-> OME
-> LL-HLS
-> ONAIR 웹
```

## 2. 장래 확장 구조

```text
OBS
-> OME Origin
-> CDN
-> ONAIR 웹
```

OME는 원본 서버, 즉 Origin 역할을 합니다. CDN은 시청자에게 가까운 서버에서 playlist와 segment를 전달합니다.

## 3. CDN이 필요한 때

시청자가 늘어나면 OME가 직접 감당해야 하는 트래픽이 커집니다.

예시 계산:

```text
트래픽 Mbps = 시청자 수 x 영상 비트레이트 Mbps
```

예를 들어 4Mbps 영상이면:

| 동시 시청자 | 대략 필요한 송출 대역폭 |
| ---: | ---: |
| 50명 | 200 Mbps |
| 100명 | 400 Mbps |
| 500명 | 2,000 Mbps |
| 1,000명 | 4,000 Mbps |

서버 회선, 공유기, 방화벽, OME 성능이 이 트래픽을 버티지 못하면 CDN을 검토합니다.

## 4. CDN 도입 시 바뀌는 값

코드는 그대로 두고 `.env`의 재생 주소를 CDN 주소로 바꿉니다.

현재 예시:

```text
ONAIR_LLHLS_PLAYLIST_URL=http://서버IP:13333/onair/onair/master.m3u8
```

CDN 도입 후 예시:

```text
ONAIR_LLHLS_PLAYLIST_URL=https://cdn.example.com/onair/onair/master.m3u8
```

## 5. LL-HLS와 CDN 캐시 주의사항

LL-HLS는 작은 part와 playlist를 자주 갱신합니다. 그래서 CDN 캐시 설정을 잘못하면 영상이 늦게 나오거나 멈출 수 있습니다.

주의할 점:

- playlist는 너무 오래 캐시하지 않습니다.
- segment와 part는 짧게 캐시하되 Origin 부하를 줄이는 균형이 필요합니다.
- 토큰을 URL query에 붙이면 CDN 캐시 키가 복잡해질 수 있습니다.
- CDN이 HTTP/2, range request, CORS를 잘 처리하는지 테스트해야 합니다.

## 6. CDN 도입 전 체크리스트

1. 동시접속자 목표를 정합니다.
2. 평균 비트레이트를 정합니다.
3. 예상 시청 시간을 계산합니다.
4. 월 트래픽 비용을 계산합니다.
5. CDN에서 LL-HLS가 정상 재생되는지 테스트합니다.
6. iPhone Safari와 Android Chrome을 모두 테스트합니다.
7. 토큰 또는 signed URL 방식을 정합니다.
8. OME Origin이 외부에서 직접 노출되지 않게 할지 결정합니다.

확실하지 않음: 사용할 CDN 사업자, 비용, 캐시 정책은 아직 결정되지 않았습니다.

