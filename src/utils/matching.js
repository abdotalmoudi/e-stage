import { INTERNSHIP_TYPES } from "../data/constants.js";

function normalize(str) {
  return (str || "").trim().toLowerCase();
}

/**
 * Calculates a deterministic, transparent compatibility score (0-100)
 * between a student's real profile (+ optional valid CV analysis + offers)
 * and a company / offer. Never uses random numbers.
 */
export function calculateCompanyMatch(studentProfile, company, latestCv = null, companyOffers = []) {
  const reasons = [];
  const studentSkills = Array.from(
    new Set([
      ...(studentProfile?.skills || []),
      ...(latestCv?.extracted_skills || []),
    ])
  );
  const studentSkillsLower = studentSkills.map(normalize);

  // Merge required skills from company and its active offers
  const offerSkills = companyOffers.flatMap((o) => o.required_skills || []);
  const targetSkills = Array.from(
    new Set([...(company?.required_skills || []), ...offerSkills])
  );

  // 1. Study field alignment (25 pts)
  let fieldScore = 0;
  const studentField = normalize(studentProfile?.study_field);
  const companyFields = Array.from(
    new Set([
      ...(company?.study_fields || []),
      ...companyOffers.map((o) => o.study_field).filter(Boolean),
    ])
  );
  if (studentField && companyFields.some((f) => normalize(f) === studentField)) {
    fieldScore = 25;
    reasons.push(`Matches your ${studentProfile.study_field} study field`);
  } else if (
    studentField &&
    companyFields.some(
      (f) =>
        normalize(f).includes(studentField.split(" ")[0]) ||
        studentField.includes(normalize(f).split(" ")[0])
    )
  ) {
    fieldScore = 14;
    reasons.push(`Related to your ${studentProfile.study_field} background`);
  }

  // 2. Skills overlap (30 pts)
  const matchedSkills = targetSkills.filter((skill) =>
    studentSkillsLower.includes(normalize(skill))
  );
  const missingSkills = targetSkills.filter(
    (skill) => !studentSkillsLower.includes(normalize(skill))
  );

  let skillsScore = 0;
  if (targetSkills.length > 0 && studentSkills.length > 0) {
    const ratio = matchedSkills.length / Math.min(targetSkills.length, 6);
    skillsScore = Math.round(Math.min(1, ratio) * 30);
    if (matchedSkills.length > 0) {
      reasons.push(
        `${matchedSkills.length} matching skill${matchedSkills.length > 1 ? "s" : ""}: ${matchedSkills
          .slice(0, 4)
          .join(", ")}`
      );
    }
  }

  // 3. Internship type alignment (15 pts)
  let typeScore = 0;
  const studentType = studentProfile?.internship_type;
  const companyTypes = Array.from(
    new Set([
      ...(company?.internship_types || []),
      ...companyOffers.map((o) => o.internship_type).filter(Boolean),
    ])
  );
  if (studentType && companyTypes.includes(studentType)) {
    typeScore = 15;
    reasons.push(
      `Supports ${INTERNSHIP_TYPES[studentType]?.shortLabel || studentType} internships`
    );
  }

  // 4. City / preferred cities alignment (12 pts)
  let cityScore = 0;
  const preferredCities = Array.from(
    new Set(
      [
        studentProfile?.city,
        ...(studentProfile?.preferred_cities || []),
      ].filter(Boolean)
    )
  ).map(normalize);

  const companyCities = Array.from(
    new Set(
      [
        company?.city,
        ...(company?.cities || []),
        ...companyOffers.map((o) => o.city),
      ].filter(Boolean)
    )
  );

  const matchedCity = companyCities.find((c) =>
    preferredCities.includes(normalize(c))
  );
  if (matchedCity) {
    cityScore = 12;
    reasons.push(`Available in your preferred city (${matchedCity})`);
  } else if (companyCities.some((c) => normalize(c).includes("remote"))) {
    cityScore = 8;
    reasons.push("Offers remote / hybrid flexibility");
  }

  // 5. Languages alignment (8 pts)
  let languageScore = 0;
  const studentLangs = (studentProfile?.languages || [])
    .map((l) => (typeof l === "string" ? l : l?.name))
    .filter(Boolean)
    .map(normalize);
  const companyLangs = company?.preferred_languages || ["French", "English"];
  const langHits = companyLangs.filter((l) =>
    studentLangs.includes(normalize(l))
  );
  if (companyLangs.length > 0 && langHits.length > 0) {
    languageScore = Math.round((langHits.length / companyLangs.length) * 8);
    reasons.push(`Language fit: ${langHits.join(", ")}`);
  }

  // 6. Education level alignment (5 pts)
  let eduScore = 0;
  const studentEdu = studentProfile?.education_level;
  const companyEdus = company?.preferred_education_levels || [];
  if (studentEdu && companyEdus.includes(studentEdu)) {
    eduScore = 5;
  }

  // 7. Verified CV readiness bonus (5 pts)
  const cvBonus = latestCv?.is_valid_cv ? 5 : 0;
  if (cvBonus > 0) {
    reasons.push("Verified PDF CV ready for submission");
  }

  const total = Math.min(
    100,
    fieldScore +
      skillsScore +
      typeScore +
      cityScore +
      languageScore +
      eduScore +
      cvBonus
  );

  return {
    score: total,
    reasons,
    matchedSkills,
    missingSkills,
    breakdown: {
      fieldScore,
      skillsScore,
      typeScore,
      cityScore,
      languageScore,
      eduScore,
      cvBonus,
    },
  };
}

export function rankCompaniesForStudent(
  studentProfile,
  companies = [],
  latestCv = null,
  offers = []
) {
  return companies
    .map((company) => {
      const companyOffers = offers.filter(
        (o) => o.company_id === company.id && o.status === "active"
      );
      const match = calculateCompanyMatch(
        studentProfile,
        company,
        latestCv,
        companyOffers
      );
      return {
        ...company,
        offers: companyOffers,
        match,
        score: match.score,
      };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}
