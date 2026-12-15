import mongoose from 'mongoose';

const DEFAULT_ABOUT = [
  "I'm Obsa Tesfaye Demesa, a motivated and patient Full-Stack Developer and 4th-year Computer Science student at Haramaya University, College of Computing and Informatics.",
  'I have practical experience in web development, graphic design, and software projects. I specialize in building robust, scalable applications using the MERN stack — MongoDB, Express, React, and Node.js.',
  "I'm passionate about solving real problems with clean code, continuously learning new technologies, and creating digital solutions that make a difference. Currently seeking opportunities to apply and grow my skills professionally.",
].join('\n\n');

const profileSchema = new mongoose.Schema(
  {
    key:               { type: String, default: 'main', unique: true },
    fullName:          { type: String, required: true, trim: true, maxlength: 100 },
    professionalTitle: { type: String, required: true, trim: true, maxlength: 160 },
    aboutMe:           { type: String, required: true, trim: true, maxlength: 5000 },
    profilePhoto:      { type: String, trim: true, default: '/images/profile.png' },
    phone:             { type: String, trim: true, default: '', maxlength: 40 },
    email:             { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    location:          { type: String, trim: true, default: '', maxlength: 120 },
    linkedinUrl:       { type: String, trim: true, default: '', maxlength: 300 },
    githubUrl:         { type: String, trim: true, default: '', maxlength: 300 },
    telegramUrl:       { type: String, trim: true, default: 'https://t.me/Obsa_dev', maxlength: 300 },
    availability:      { type: String, trim: true, default: 'Open to Work', maxlength: 120 },
    openToWork:        { type: Boolean, default: true },
    taglines: {
      type: [String],
      default: [
        'Full-Stack Developer',
        'MERN Stack Engineer',
        'Backend Developer',
        'React Developer',
        'CS Student @ Haramaya University',
      ],
    },
    languages: {
      type: [
        {
          name:  { type: String, trim: true },
          level: { type: String, trim: true },
        },
      ],
      default: [
        { name: 'Afaan Oromo', level: 'Native' },
        { name: 'Amharic',     level: 'Fluent' },
        { name: 'English',     level: 'Intermediate' },
      ],
    },
  },
  { timestamps: true }
);

export const DEFAULT_PROFILE_DATA = {
  key:               'main',
  fullName:          'Obsa Tesfaye Demesa',
  professionalTitle: 'Full-Stack Developer (MERN) | Computer Science Student',
  aboutMe:           DEFAULT_ABOUT,
  profilePhoto:      '/images/profile.png',
  phone:             '+251 931 597 986',
  email:             'obsatesfaye6370@gmail.com',
  location:          'Haramaya University, Ethiopia',
  linkedinUrl:       'https://www.linkedin.com/in/obsa-tesfaye-demesa-67a41a363',
  githubUrl:         'https://github.com/obsinan7986',
  telegramUrl:       'https://t.me/Obsa_dev',
  availability:      'Open to Work',
  openToWork:        true,
};

profileSchema.statics.getOrCreateDefault = async function () {
  const existing = await this.findOne({ key: 'main' });
  if (existing) return existing;
  return this.create(DEFAULT_PROFILE_DATA);
};

export default mongoose.model('Profile', profileSchema);
