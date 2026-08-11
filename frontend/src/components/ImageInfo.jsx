/**
 * ImageInfo
 * ---------
 * Displays geometry and pixel-statistics for an image.
 * Props:
 *   info  – object returned by /api/info  (null while loading)
 *   fileSizeMB – string like "2.40"
 */
export default function ImageInfo({ info, fileSizeMB }) {
  if (!info) return null;

  const rows = [
    {
      section: "GEOMETRY",
      items: [
        { label: "Resolution",   value: `${info.width} × ${info.height}` },
        { label: "Channels",     value: info.channels },
        { label: "Color space",  value: info.color_space },
        { label: "Data type",    value: info.dtype },
        { label: "File size",    value: `${fileSizeMB} MB` },
      ],
    },
    {
      section: "STATISTICS",
      items: [
        { label: "Brightness",   value: info.brightness },
        { label: "Contrast",     value: info.contrast },
        { label: "Mean R",       value: info.mean_r, color: "#f87171" },
        { label: "Mean G",       value: info.mean_g, color: "#4ade80" },
        { label: "Mean B",       value: info.mean_b, color: "#60a5fa" },
      ],
    },
  ];

  return (
    <div className="image-info">
      {rows.map(({ section, items }) => (
        <div key={section} className="image-info-section">
          <div className="image-info-section-title">{section}</div>
          <table className="image-info-table">
            <tbody>
              {items.map(({ label, value, color }) => (
                <tr key={label}>
                  <td className="image-info-label">{label}</td>
                  <td className="image-info-value" style={color ? { color } : undefined}>
                    {value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
