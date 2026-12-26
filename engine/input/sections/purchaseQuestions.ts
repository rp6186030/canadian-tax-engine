// T4002 pp. 7–10, 77 and 90–91. See docs/business-cca-2025.md for the earlier ownership limit.
export const independentSeller = "I dealt at arm's length with each seller. We were unrelated for tax purposes and each acted independently.";

export function previousOwnership(item: 'any of these items' | 'any of these purchases' | 'it') {
  return "As far as I know, neither I nor anyone I did not deal with at arm's length owned or acquired " + item + " before. I counted a relative, business or partnership only if we did not deal at arm's length.";
}
