// Cut a soft corridor through the canopy from the lens to the avatar.
// View-space interpolation measures the actual fragment on a long branch.
// Dithering preserves depth writes and avoids sorting instanced cutout leaves.
export const canopyVisibility = `
  float distanceAhead=-groveView.z;
  if (uPassage>0. && distanceAhead<uPassage+1.36) {
    float gap=length(vec3(groveView.xy, max(0.,distanceAhead-uPassage)));
    float coverage=smoothstep(.83,1.36,gap)*smoothstep(.55,1.42,distanceAhead);
    if (coverage<1. && coverage<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;
  }
`
